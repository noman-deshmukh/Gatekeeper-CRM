import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Client } from '@elastic/elasticsearch';

@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);
  private client: Client | null = null;
  private connected = false;

  async onModuleInit() {
    const node = process.env.ELASTICSEARCH_URL || 'http://localhost:9200';
    try {
      this.client = new Client({ node, requestTimeout: 1500 });
      await this.client.ping();
      this.connected = true;
      this.logger.log(`Connected to Elasticsearch at ${node}`);
    } catch {
      this.connected = false;
      this.logger.warn('Elasticsearch not reachable; queries will use PostgreSQL search');
    }
  }

  isConnected() {
    return this.connected;
  }

  async indexDocument(index: 'leads' | 'partners', id: number, doc: Record<string, any>) {
    if (!this.connected || !this.client) return;
    await this.client
      .index({
        index: `gatekeeper_${index}`,
        id: String(id),
        document: doc,
      })
      .catch(() => {});
  }

  async searchLeads(query: string): Promise<number[] | null> {
    if (!this.connected || !this.client || !query.trim()) return null;
    try {
      const res = await this.client.search({
        index: 'gatekeeper_leads',
        size: 50,
        query: {
          multi_match: {
            query,
            fields: ['name', 'phone', 'email', 'leadCode', 'societyName'],
            fuzziness: 'AUTO',
          },
        },
      });
      return res.hits.hits.map((h) => Number(h._id)).filter((n) => !Number.isNaN(n));
    } catch {
      return null;
    }
  }
}

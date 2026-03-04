export interface BufferedResult {
  id: string;
  content: string;
  createdAt: number;
  totalPages: number;
  pageSize: number;
}

export interface PaginatedPage {
  content: string;
  page: number;
  totalPages: number;
  hasMore: boolean;
}

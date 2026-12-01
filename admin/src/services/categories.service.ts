import type { AdminCategory, CategoryList, CategoryPayload } from '@/types/categories';
import { request } from './api';

export const listCategories = () => request<CategoryList>('/admin/categories');

export const createCategory = (input: CategoryPayload) => request<{ category: AdminCategory }>('/admin/categories', { method: 'POST', body: input });

export const updateCategory = (slug: string, patch: CategoryPayload) => request<{ category: AdminCategory }>(`/admin/categories/${encodeURIComponent(slug)}`, { method: 'PATCH', body: patch });

/** a category that still has courses needs `moveTo`: where those courses go */
export const deleteCategory = (slug: string, moveTo?: string) =>
  request<{ name: string; moved: number; movedTo: string }>(`/admin/categories/${encodeURIComponent(slug)}`, { method: 'DELETE', query: moveTo ? { moveTo } : undefined });

export const reorderCategories = (slugs: string[]) => request<{ count: number }>('/admin/categories/reorder', { method: 'PATCH', body: { slugs } });

export const bulkCategoryStatus = (slugs: string[], patch: { isActive?: boolean; onHome?: boolean }) =>
  request<{ count: number }>('/admin/categories/bulk-status', { method: 'PATCH', body: { slugs, ...patch } });

export const syncCategories = () => request<{ created: number; names: string[] }>('/admin/categories/sync', { method: 'POST' });
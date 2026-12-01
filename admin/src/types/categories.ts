export interface AdminCategory {
  slug: string;
  name: string;
  description: string;
  image: string;
  icon: string;
  order: number;
  /** visible on the website at all */
  isActive: boolean;
  /** also shown in the homepage "Course Categories" section */
  onHome: boolean;
  courseCount: number;
  liveCourseCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryStats {
  total: number;
  active: number;
  hidden: number;
  onHome: number;
  empty: number;
  courses: number;
}

export interface CategoryList {
  categories: AdminCategory[];
  stats: CategoryStats;
}

export type CategoryFilter = 'all' | 'active' | 'hidden' | 'home' | 'empty';

export interface CategoryPayload {
  name?: string;
  slug?: string;
  description?: string;
  image?: string;
  icon?: string;
  isActive?: boolean;
  onHome?: boolean;
}
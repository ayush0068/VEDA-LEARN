export interface HealthResponse {
  success: boolean;
  status: string;
  service: string;
  environment: string;
  uptime: number;
  timestamp: string;
  database: 'connected' | 'disconnected' | 'connecting' | 'disconnecting' | 'unknown';
}

export interface NavItem {
  label: string;
  to: string;
}

export interface Feature {
  key: string;
  title: string;
  description: string;
  icon: string;
  order?: number;
  /** false = managed in admin as 'not on the homepage' (still a Courses-page filter) */
  onHome?: boolean;
  /** live courses in this category */
  courseCount?: number;
}

export interface ApiListResponse<T> {
  success: boolean;
  count: number;
  data: T[];
}

export interface ApiItemResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  image: string;
  icon: string;
  order?: number;
  /** false = not on the homepage (set in the admin Categories page); still a filter on the Courses page */
  onHome?: boolean;
  /** live courses in this category */
  courseCount?: number;
}

export interface Course {
  slug: string;
  title: string;
  category: string;
  image: string;
  icon: string;
  rating: number;
  studentsCount: number;
  price: number;
  originalPrice?: number;
  isFree?: boolean; // free course: any signed-in student can learn it without paying
  badge?: string;
  order?: number;
  // Courses page (all optional, so older API responses still work)
  description?: string;
  instructor?: string; // teacher name (cart page)
  weeks?: number;
  lessons?: number;
  level?: string; // Beginner | Intermediate | Advanced | All Levels
  language?: string; // English | Hindi
  createdAt?: string; // ISO date, used by "Newest"
  // Course page media (set in the admin panel)
  previewVideo?: string; // uploaded file, or a YouTube / mp4 link
  syllabus?: string; // syllabus PDF link
}

// Auth
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  /** profile photo (small data URL), empty when none was uploaded */
  avatar?: string;
  /** side of the screen for the phone search button */
  searchSide?: 'left' | 'right';
  /** true while the account still uses a temporary password an admin generated (must be changed first) */
  mustChangePassword?: boolean;
  createdAt?: string;
}

export interface AuthPayload {
  user: User;
  token: string;
}

// Cart
export interface CartSummary {
  itemCount: number;
  /** sum of the original (before-discount) prices */
  listTotal: number;
  courseDiscount: number;
  couponDiscount: number;
  total: number;
  savings: number;
  savingsPercent: number;
}

export interface CartCoupon {
  code: string;
  label: string;
  /** rupees taken off */
  amount: number;
}

/** Everything the cart page shows (GET /cart for signed-in users, POST /cart/preview for guests). */
export interface CartView {
  items: Course[];
  summary: CartSummary;
  coupon: CartCoupon | null;
  couponError?: string;
  recommended: Course[];
}

/** Light response of the cart mutation endpoints. */
export interface CartState {
  slugs: string[];
  count: number;
  couponCode: string | null;
}
import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Crown,
  FileText,
  House,
  Layers,
  LayoutGrid,
  Megaphone,
  MessageSquareQuote,
  CirclePlay,
  ShieldCheck,
  ShoppingCart,
  SquarePen,
  Ticket,
  UserCog,
  Users,
  UsersRound,
  Video,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ModuleKey } from '@/types/team';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** the permission that shows this item (items without one, or with superOnly, are for the super admin) */
  module?: ModuleKey;
  superOnly?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const DASHBOARD_ITEM: NavItem = { label: 'Dashboard', to: '/', icon: House };

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'User Management',
    items: [
      { label: 'Students', to: '/students', icon: UsersRound, module: 'students' },
      { label: 'Instructors', to: '/instructors', icon: Users, module: 'instructors' },
      { label: 'Admins & Roles', to: '/admins-roles', icon: ShieldCheck, superOnly: true },
    ],
  },
  {
    title: 'Course Management',
    items: [
      { label: 'Courses', to: '/courses', icon: BookOpen, module: 'courses' },
      { label: 'Categories', to: '/categories', icon: LayoutGrid, module: 'categories' },
      { label: 'Modules & Lessons', to: '/modules-lessons', icon: Layers, module: 'curriculum' },
      { label: 'Quizzes & Assignments', to: '/quizzes-assignments', icon: ClipboardCheck, module: 'assessments' },
      { label: 'Certificates', to: '/certificates', icon: Award },
    ],
  },
  {
    title: 'Live Classes',
    items: [
      { label: 'Live Classes', to: '/live-classes', icon: Video, module: 'liveClasses' },
      { label: 'Schedules', to: '/schedules', icon: CalendarDays },
      { label: 'Recordings', to: '/recordings', icon: CirclePlay },
    ],
  },
  {
    title: 'Commerce',
    items: [
      { label: 'Orders', to: '/orders', icon: ShoppingCart },
      { label: 'Payments', to: '/payments', icon: CreditCard },
      { label: 'Coupons & Offers', to: '/coupons-offers', icon: Ticket },
      { label: 'Subscriptions', to: '/subscriptions', icon: Crown },
    ],
  },
  {
    title: 'Content & Community',
    items: [
      { label: 'Pages & Content', to: '/pages-content', icon: FileText },
      { label: 'Blog & Articles', to: '/blog-articles', icon: SquarePen },
      { label: 'Community', to: '/community', icon: UserCog },
      { label: 'Testimonials', to: '/testimonials', icon: MessageSquareQuote },
      { label: 'Announcements', to: '/announcements', icon: Megaphone },
    ],
  },
];

/** pathname -> readable title (used by the placeholder page) */
export const titleForPath = (pathname: string): string => {
  const all = [DASHBOARD_ITEM, ...NAV_GROUPS.flatMap((g) => g.items)];
  const hit = all.find((i) => i.to === pathname);
  if (hit) return hit.label;

  return (
    pathname
      .split('/')
      .filter(Boolean)
      .map((part) => part.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
      .join(' · ') || 'Page'
  );
};
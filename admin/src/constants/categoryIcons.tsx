import {
  BookOpen, Bell, Brain, Compass, Droplets, Eye, Feather, Flame, Flower2, Gem, Globe, GraduationCap, Hand, Heart, House, Infinity as InfinityIcon,
  Landmark, Leaf, Library, Moon, Mountain, Music, Orbit, ScrollText, Sparkles, Sprout, Star, Sun, Sunrise, Users, Wind,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Icons an admin can pick for a category. The keys are saved in the database and drawn by the website, so a key
 * added here must also be added to client/src/constants/icons.ts.
 */
export const ICON_OPTIONS: { key: string; label: string; icon: LucideIcon | null }[] = [
  { key: 'sparkles', label: 'Sparkles', icon: Sparkles },
  { key: 'orbit', label: 'Astrology', icon: Orbit },
  { key: 'house', label: 'Home / Vastu', icon: House },
  { key: 'landmark', label: 'Temple', icon: Landmark },
  { key: 'scroll-text', label: 'Scriptures', icon: ScrollText },
  { key: 'book-open', label: 'Book', icon: BookOpen },
  { key: 'library', label: 'Library', icon: Library },
  { key: 'flower', label: 'Lotus', icon: Flower2 },
  { key: 'sprout', label: 'Growth', icon: Sprout },
  { key: 'leaf', label: 'Ayurveda', icon: Leaf },
  { key: 'om', label: 'Om', icon: null },
  { key: 'meditation', label: 'Meditation', icon: null },
  { key: 'sun', label: 'Sun', icon: Sun },
  { key: 'sunrise', label: 'Sunrise', icon: Sunrise },
  { key: 'moon', label: 'Moon', icon: Moon },
  { key: 'star', label: 'Star', icon: Star },
  { key: 'flame', label: 'Fire / Yagya', icon: Flame },
  { key: 'droplets', label: 'Water', icon: Droplets },
  { key: 'wind', label: 'Breath', icon: Wind },
  { key: 'mountain', label: 'Mountain', icon: Mountain },
  { key: 'heart', label: 'Heart', icon: Heart },
  { key: 'brain', label: 'Mind', icon: Brain },
  { key: 'hand', label: 'Mudra', icon: Hand },
  { key: 'eye', label: 'Insight', icon: Eye },
  { key: 'gem', label: 'Gemstones', icon: Gem },
  { key: 'feather', label: 'Feather', icon: Feather },
  { key: 'music', label: 'Mantra / Music', icon: Music },
  { key: 'bell', label: 'Bell / Puja', icon: Bell },
  { key: 'compass', label: 'Direction', icon: Compass },
  { key: 'infinity', label: 'Infinity', icon: InfinityIcon },
  { key: 'globe', label: 'World', icon: Globe },
  { key: 'users', label: 'Community', icon: Users },
  { key: 'graduation-cap', label: 'Learning', icon: GraduationCap },
];

function MeditationIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 8v4.5M8 10.5c2.5 1.6 5.5 1.6 8 0M5 19c2.2-.2 4-1.6 7-1.6s4.8 1.4 7 1.6M7.5 17.5c-.4-2.2 1-3.6 4.5-3.6s4.9 1.4 4.5 3.6" />
    </svg>
  );
}

/** the icon for a saved key (unknown keys fall back to sparkles, like the website does) */
export function CategoryIcon({ name, size = 22 }: { name: string; size?: number }) {
  if (name === 'om') {
    return (
      <span className="font-bold leading-none" style={{ fontSize: size * 1.05 }} aria-hidden>
        ॐ
      </span>
    );
  }
  if (name === 'meditation') return <MeditationIcon size={size} />;
  const Icon = ICON_OPTIONS.find((o) => o.key === name)?.icon ?? Sparkles;
  return <Icon size={size} strokeWidth={1.6} aria-hidden />;
}
/** Photos from thepamperedpawada.com, bundled with the app. */
export const Photos = {
  hero: require('@/assets/brand/hero.jpg'),
  boarding: require('@/assets/brand/boarding.jpg'),
  daycare: require('@/assets/brand/daycare.jpg'),
  grooming: require('@/assets/brand/grooming.jpg'),
  training: require('@/assets/brand/training.jpg'),
  walking: require('@/assets/brand/walking.jpg'),
  shuttle: require('@/assets/brand/shuttle.jpg'),
  story: require('@/assets/brand/story.jpg'),
  gallery1: require('@/assets/brand/gallery1.jpg'),
  gallery2: require('@/assets/brand/gallery2.jpg'),
  gallery3: require('@/assets/brand/gallery3.jpg'),
} as const;

export const Logo = require('@/assets/brand/logo.png');
export const LogoWhite = require('@/assets/brand/logo-white.png');
export const BowlIcon = require('@/assets/brand/icon.png');

export function petPhoto(key?: string) {
  return key && key in Photos ? Photos[key as keyof typeof Photos] : null;
}

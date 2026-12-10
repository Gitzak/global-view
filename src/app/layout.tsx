import type { Metadata } from 'next';
import './globals.css';
import './map-layout.css';
import './workspace.css';
export const metadata: Metadata = {
  title: 'Global View — A world worth exploring',
  description: 'Explore our planet in 3D. Discover places, satellite imagery, local weather and stories from across the globe.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><link rel="stylesheet" href="/cesium/Widgets/widgets.css" /></head><body>{children}</body></html>;
}

import MapLoader from '@/components/MapLoader';
import { getGraph } from '@/lib/getGraph';

export const revalidate = 3600;

export default async function Page() {
  return <MapLoader graph={await getGraph()} />;
}

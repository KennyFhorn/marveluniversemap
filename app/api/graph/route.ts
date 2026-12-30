import { getGraph } from '@/lib/getGraph';

export const revalidate = 3600;

export async function GET() {
  return Response.json(await getGraph());
}

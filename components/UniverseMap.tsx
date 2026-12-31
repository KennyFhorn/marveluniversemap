'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import ForceGraph3D from 'react-force-graph-3d';
import * as THREE from 'three';
import type { Graph, Kind, Link, Title } from '@/lib/types';
import { CARD_H, CARD_W, drawCard } from './card';
import { positions, type LayoutName, type Order } from './layout';
import CharacterMenu from './CharacterMenu';
import HowTo from './HowTo';
import Panel from './Panel';
import TableView from './TableView';
import { useZoomPull } from './useZoomPull';
import { useGather } from './useGather';
import { FOLLOWS } from './follows';
import { headliners } from './heroes';
import { filterFor, search, type Suggestion } from './search';

export const STRINGS: Record<Kind, { label: string; color: string; curve: number }> = {
  release: { label: 'Release order', color: '#38bdf8', curve: 0 },
  story: { label: 'Story order', color: '#facc15', curve: 0.22 },
  credits: { label: 'End-credit teases', color: '#ff3b3b', curve: 0.4 },
  crossover: { label: 'Multiverse crossovers', color: '#a78bfa', curve: -0.25 },
  follows: { label: 'Sequels and spin-offs', color: '#4ade80', curve: -0.4 },
};

type GraphNode = Title & { x?: number; y?: number; z?: number; fx?: number; fy?: number; fz?: number };
type GraphLink = Omit<Link, 'source' | 'target'> & { source: string | GraphNode; target: string | GraphNode };
const endId = (end: string | GraphNode) => (typeof end === 'string' ? end : end.id);

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex overflow-hidden rounded-md border border-white/15">
      {options.map(([key, label]) => (
        <button key={key} onClick={() => onChange(key)} aria-pressed={value === key}
          className={`flex-1 px-2 py-1 ${value === key ? 'bg-red-600 text-white' : 'text-slate-300 hover:bg-white/10'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

export default function UniverseMap({ graph: stored }: { graph: Graph }) {
  const graph = useMemo(() => {
    const ids = new Set(stored.nodes.map((n) => n.id));
    return { ...stored, links: [...stored.links, ...FOLLOWS.filter((l) => ids.has(l.source) && ids.has(l.target))] };
  }, [stored]);
  // Phones and tablets open in 3D depth layers, with slower controls.
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [dims, setDims] = useState<'3d' | '2d'>('3d');
  const [layout, setLayout] = useState<LayoutName>(() => (touch ? 'layers' : 'web'));
  const [order, setOrder] = useState<Order>('story');
  const [on, setOn] = useState<Record<Kind, boolean>>({ release: false, story: true, credits: true, crossover: false, follows: true });
  // The Release / Story buttons and the two order strings always move together.
  const chooseOrder = (next: Order) => {
    setOrder(next);
    setOn((now) => ({ ...now, release: next === 'release', story: next === 'story' }));
  };
  const toggleString = (kind: Kind) => {
    if ((kind === 'release' || kind === 'story') && !on[kind]) chooseOrder(kind);
    else setOn({ ...on, [kind]: !on[kind] });
  };
  const [selected, setSelected] = useState<string | null>(null);
  // The X on the details panel only puts the panel away; the gathered titles stay.
  const [panelClosed, setPanelClosed] = useState(false);
  // The panel can describe another card in the group without the group changing.
  const [viewing, setViewing] = useState<string | null>(null);
  useEffect(() => { setPanelClosed(false); setViewing(null); }, [selected]);
  const [spoilers, setSpoilers] = useState(false);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<{ kind: Suggestion['kind']; key: string } | null>(null);
  const [cameos, setCameos] = useState(true);
  const [reverse, setReverse] = useState(false);
  const [table, setTable] = useState(false);
  const [menu, setMenu] = useState(() => window.innerWidth > 768);
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [images, setImages] = useState(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fg = useRef<any>(null);
  const cards = useRef(new Map<string, { canvas: HTMLCanvasElement; image: HTMLImageElement | null; texture: THREE.CanvasTexture }>());

  useEffect(() => {
    const resize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const portrait = size.height > size.width;

  const badgeOf = useCallback((n: Title) => (order === 'story' ? n.storyOrder : n.releaseOrder), [order]);

  const card = useCallback((n: Title) => {
    let c = cards.current.get(n.id);
    if (!c) {
      const canvas = document.createElement('canvas');
      drawCard(canvas, n, null, badgeOf(n));
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      c = { canvas, image: null, texture };
      cards.current.set(n.id, c);
      if (n.poster) {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => { cards.current.get(n.id)!.image = image; setImages((v) => v + 1); };
        image.src = n.poster;
      }
    }
    return c;
  }, [badgeOf]);

  // Repaint cards when a poster arrives or the numbering changes.
  useEffect(() => {
    for (const n of graph.nodes) {
      const c = cards.current.get(n.id);
      if (!c) continue;
      drawCard(c.canvas, n, c.image, badgeOf(n));
      c.texture.needsUpdate = true;
    }
  }, [graph.nodes, badgeOf, images]);

  // The graph libraries mutate what they are given, so hand them copies.
  const data = useMemo(() => {
    const fixed = positions(graph.nodes, layout, order, portrait ? 6 : 9);
    return {
      nodes: graph.nodes.map((n): GraphNode => {
        const p = fixed.get(n.id);
        if (!p) return { ...n };
        const flat = dims === '2d';
        // In 2D the depth layers are spread side by side so they do not stack.
        const x = flat && layout === 'layers' ? p.x - p.z * 3 : p.x;
        const y = flat && layout === 'spiral' ? p.z : p.y;
        return { ...n, fx: x, fy: flat ? -y : y, fz: p.z, x, y: flat ? -y : y, z: p.z };
      }),
      links: graph.links.map((l): GraphLink => ({ ...l })),
    };
  }, [graph, layout, order, dims, portrait]);

  // Every other title featuring the character this one is about, split by release date.
  const saga = useMemo(() => {
    const names = selected ? headliners(selected) : [];
    const ids = new Set(graph.characters.filter((c) => names.includes(c.name))
      .flatMap((c) => (cameos ? [...c.titles, ...c.credits] : c.titles)));
    const at = graph.nodes.find((n) => n.id === selected)?.releaseOrder ?? 0;
    const others = graph.nodes.filter((n) => ids.has(n.id) && n.id !== selected).sort((a, b) => a.releaseOrder - b.releaseOrder);
    return {
      before: others.filter((n) => n.releaseOrder < at).map((n) => n.id),
      after: others.filter((n) => n.releaseOrder > at).map((n) => n.id),
    };
  }, [selected, graph, cameos]);

  const near = useMemo(() => {
    if (!selected) return null;
    const ids = new Set([selected, ...saga.before, ...saga.after]);
    for (const l of graph.links) {
      if (!on[l.kind]) continue;
      if (l.source === selected) ids.add(l.target);
      if (l.target === selected) ids.add(l.source);
    }
    return ids;
  }, [selected, graph.links, on, saga]);

  const spread = useZoomPull({ fg, nodes: data.nodes, active: dims === '3d', frozen: !!selected });

  const stars = useRef<THREE.Points | null>(null);
  const { onDrag, onDragEnd } = useGather({
    stars,
    fg, nodes: data.nodes, links: graph.links, saga, on, selected, flat: dims === '2d',
    width: size.width, height: size.height, spread, onDragSelect: setSelected,
  });

  useEffect(() => setSelected(null), [data]);

  useEffect(() => {
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null);
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);

  // Pressing on a card makes the library switch the camera controls off before they see the button come
  // up, which left the view turning with the mouse. Switch them back on first.
  useEffect(() => {
    const restore = () => {
      const controls = dims === '3d' ? fg.current?.controls() : null;
      if (controls) controls.enabled = true;
    };
    window.addEventListener('pointerup', restore, true);
    return () => window.removeEventListener('pointerup', restore, true);
  }, [dims]);

  // How far a drag or swipe turns the 3D map. Set apart from the effect below, so flipping the direction
  // keeps the speed a gathered cluster has adjusted.
  useEffect(() => {
    const controls = dims === '3d' ? fg.current?.controls() : null;
    if (controls) controls.rotateSpeed = touch ? 1.5 : 3;
  }, [dims, touch]);

  // 3D only: Ctrl or Cmd turns a drag into a slide, Alt or Option into a zoom. Reverse flips directions.
  useEffect(() => {
    const controls = dims === '3d' ? fg.current?.controls() : null;
    if (!controls) return;
    const sign = reverse ? -1 : 1;
    for (const speed of ['rotateSpeed', 'zoomSpeed', 'panSpeed']) controls[speed] = Math.abs(controls[speed]) * sign;
    if (touch) {
      // No coasting after the finger lifts.
      controls.staticMoving = true;
      controls.zoomSpeed = 0.6 * sign;
    }
    const keys = (e: KeyboardEvent) => {
      controls.mouseButtons.LEFT = e.ctrlKey || e.metaKey ? THREE.MOUSE.PAN : e.altKey ? THREE.MOUSE.DOLLY : THREE.MOUSE.ROTATE;
      if (e.key === 'Alt') e.preventDefault();
    };
    window.addEventListener('keydown', keys);
    window.addEventListener('keyup', keys);
    return () => { window.removeEventListener('keydown', keys); window.removeEventListener('keyup', keys); };
  }, [dims, reverse, touch]);

  // A slide or pinch must not count as a tap, or lifting the fingers would drop the focus.
  const gesture = useRef({ down: new Map<number, { x: number; y: number }>(), moved: false });
  const fingerDown = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (e.isPrimary) { g.down.clear(); g.moved = false; }
    g.down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.down.size > 1) g.moved = true;
  };
  const fingerMove = (e: React.PointerEvent) => {
    const start = gesture.current.down.get(e.pointerId);
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) gesture.current.moved = true;
  };

  const fingerUp = (e: React.PointerEvent) => { gesture.current.down.delete(e.pointerId); };
  // Gathered titles stay until Reset or a right-click (Esc too) lets them go.
  const letGo = () => { if (selected && !gesture.current.moved) reset(); };

  const found = useMemo(() => (picked ? null : search(graph, query, cameos)), [graph, picked, query, cameos]);
  const filter = useMemo(() => (picked ? filterFor(graph, picked.kind, picked.key, cameos) : (found?.filter ?? null)), [graph, picked, found, cameos]);
  // A search or character pick decides what is lit; otherwise the clicked title and its neighbors are.
  const lit = near ?? filter?.titles ?? null;
  const dim = 0.07;

  const touches = (l: GraphLink) =>
    selected ? endId(l.source) === selected || endId(l.target) === selected
      : !filter || (filter.titles.has(endId(l.source)) && filter.titles.has(endId(l.target)));

  const pick = (kind: Suggestion['kind'], key: string) => {
    setSelected(null);
    setQuery('');
    setPicked({ kind, key });
    if (kind === 'title') setSelected(key);
  };
  const clear = () => { setPicked(null); setQuery(''); };
  // Fit the whole map on screen. The library's own fit lets a 3D map spill off the sides of a tall screen.
  const frameAll = (ms: number) => {
    const g = fg.current;
    if (!g) return;
    if (dims !== '3d' || !portrait) return g.zoomToFit(ms, 40);
    const span = (axis: 'x' | 'y' | 'z') => {
      const values = data.nodes.map((n) => n[axis] ?? 0);
      return [Math.min(...values), Math.max(...values)];
    };
    const [[left, rightmost], [bottom, top], [, front]] = [span('x'), span('y'), span('z')];
    const tan = Math.tan((g.camera().fov * Math.PI) / 360);
    const x = (left + rightmost) / 2, y = (bottom + top) / 2;
    const distance = Math.max((top - bottom + 240) / 2 / tan, (rightmost - left + 80) / 2 / (tan * (size.width / size.height)));
    g.cameraPosition({ x, y, z: front + distance }, { x, y, z: 0 }, ms);
  };
  // Back to the opening view: nothing selected, nothing filtered, the whole map level and in frame.
  const reset = () => {
    setSelected(null);
    clear();
    const g = fg.current;
    if (!g) return;
    // Wait for gathered cards to get home before framing them.
    setTimeout(() => {
      if (dims === '3d') {
        g.camera().up.set(0, 1, 0);
        g.cameraPosition({ x: 0, y: 0, z: 1000 }, { x: 0, y: 0, z: 0 }, 0);
      }
      frameAll(600);
    }, 650);
  };

  // Bring the lit titles into view after a pick.
  useEffect(() => {
    if (!picked || picked.kind === 'title') return;
    const ids = filterFor(graph, picked.kind, picked.key, cameos).titles;
    if (ids.size < 2) { const [only] = ids; if (only) setSelected(only); return; }
    // Wait for any gathered cards to get home before framing them.
    const timer = setTimeout(() => fg.current?.zoomToFit(900, 60, (n: GraphNode) => ids.has(n.id)), 750);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, cameos, layout, dims]);
  const linkColor = (l: GraphLink) => (touches(l) ? STRINGS[l.kind].color : '#1e293b');
  const linkWidth = (l: GraphLink) => ((selected || filter) && touches(l) ? 2.5 : l.kind === 'credits' ? 1.4 : 0.7);

  // Forces and starfield are set up once per 2D/3D engine instance.
  useEffect(() => {
    const g = fg.current;
    if (!g) return;
    g.d3Force('charge').strength(-260);
    g.d3Force('link').distance(70);
    if (dims !== '3d') return;
    const points = new Float32Array(6000);
    for (let i = 0; i < points.length; i++) points[i] = (Math.random() - 0.5) * 6000;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const field = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, transparent: true, opacity: 0.75 }));
    stars.current = field;
    g.scene().add(field);
    return () => { g.scene().remove(field); stars.current = null; geometry.dispose(); };
  }, [dims]);

  // Frame the whole map once a new layout has settled. Counted in simulation steps, not seconds:
  // a background tab draws nothing, so a timer would frame the cards before they had spread out.
  const settle = useRef({ key: '', steps: 0 });
  const frameWhenSettled = () => {
    const key = `${dims}-${layout}-${order}`;
    if (settle.current.key !== key) settle.current = { key, steps: 0 };
    if (++settle.current.steps === (layout === 'web' ? 200 : 40) && !selected) frameAll(800);
  };

  const litTitles = filter
    ? graph.nodes.filter((n) => filter.titles.has(n.id)).sort((a, b) =>
        order === 'story' ? (a.storyOrder ?? 999) - (b.storyOrder ?? 999) : a.releaseOrder - b.releaseOrder)
    : [];
  const current = table ? undefined : graph.nodes.find((n) => n.id === selected);
  const shown = current && (graph.nodes.find((n) => n.id === viewing) ?? current);

  // Stable between renders: a new function makes the library rebuild every card and its drag handling.
  const cardSprite = useCallback((n: GraphNode) => {
    const material = new THREE.SpriteMaterial({ map: card(n).texture, transparent: true });
    material.opacity = lit && !lit.has(n.id) ? 0.07 : 1;
    material.depthWrite = material.opacity === 1;
    // Gathered cards always draw on top, lines included.
    const forward = !!selected && !!near?.has(n.id);
    material.depthTest = !forward;
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(30 / spread.current, (30 * CARD_H) / CARD_W / spread.current, 1);
    sprite.renderOrder = forward ? 20 : 0; // the library draws its lines at 10
    sprite.raycast = (ray, hits) => {
      // The library can keep a drag handler on cards it has since replaced. Those must not be pressable.
      if (!sprite.parent) return;
      const found: THREE.Intersection[] = [];
      THREE.Sprite.prototype.raycast.call(sprite, ray, found);
      // Gathered cards are drawn on top, so they are clicked first, even with a dim card nearer the camera.
      hits.push(...found.map((hit) => (forward ? { ...hit, distance: hit.distance / 1000 } : hit)));
    };
    return sprite;
  }, [card, lit, selected, near, spread]);

  const common = {
    ref: fg,
    width: size.width,
    height: size.height,
    graphData: data,
    backgroundColor: 'rgba(0,0,0,0)',
    // A hover tip has no place on a touch screen, where it would stick after a tap.
    nodeLabel: (n: GraphNode) => (touch ? '' : `${n.title} (${n.released.slice(0, 4)})`),
    // With titles gathered, a drag that starts on a card moves the view like any other.
    enableNodeDrag: !touch && !selected,
    linkVisibility: (l: GraphLink) => on[l.kind],
    linkColor,
    linkCurvature: (l: GraphLink) => STRINGS[l.kind].curve,
    linkDirectionalArrowLength: (l: GraphLink) => (l.kind === 'crossover' ? 0 : 5),
    linkDirectionalArrowRelPos: 0.75,
    linkDirectionalParticles: (l: GraphLink) => (l.kind === 'credits' && touches(l) ? 2 : 0),
    linkDirectionalParticleWidth: 2.4,
    // With a group up front, its cards only change what the panel describes, and dim cards do nothing.
    onNodeClick: (n: GraphNode) => {
      if (gesture.current.moved) return;
      if (!selected) return setSelected(n.id);
      if (!near?.has(n.id)) return;
      setViewing(n.id);
      setPanelClosed(false); // tapping a card again brings its details back
    },
    onNodeDrag: onDrag,
    onNodeDragEnd: onDragEnd,
    onBackgroundRightClick: letGo,
    onNodeRightClick: letGo,
    onEngineTick: frameWhenSettled,
    // The engine never stops, so gathered cards can be moved at any time.
    cooldownTicks: Infinity,
    cooldownTime: Infinity,
  };

  return (
    <main className="stars relative h-dvh w-screen overflow-hidden text-sm" onPointerDownCapture={fingerDown} onPointerMoveCapture={fingerMove} onPointerUpCapture={fingerUp}>
      {dims === '3d' ? (
        <ForceGraph3D
          key="3d"
          {...common}
          rendererConfig={{ alpha: true, antialias: true }}
          showNavInfo={false}
          linkWidth={linkWidth}
          linkOpacity={0.55}
          nodeThreeObject={cardSprite}
        />
      ) : (
        <ForceGraph2D
          key="2d"
          {...common}
          minZoom={0.15}
          maxZoom={6}
          linkWidth={linkWidth}
          autoPauseRedraw={false}
          nodeCanvasObject={(n: GraphNode, ctx: CanvasRenderingContext2D) => {
            ctx.globalAlpha = lit && !lit.has(n.id) ? dim : 1;
            ctx.drawImage(card(n).canvas, n.x! - 15, n.y! - 25, 30, (30 * CARD_H) / CARD_W);
            ctx.globalAlpha = 1;
          }}
          nodePointerAreaPaint={(n: GraphNode, color: string, ctx: CanvasRenderingContext2D) => {
            ctx.fillStyle = color;
            ctx.fillRect(n.x! - 15, n.y! - 25, 30, 50);
          }}
        />
      )}

      {table && <TableView key={order} order={order} graph={graph} only={filter?.titles ?? null} onPick={(id) => { setTable(false); setSelected(id); }} />}

      <header className="absolute left-3 top-3 flex max-h-[calc(100dvh-1.5rem)] w-64 flex-col gap-2 overflow-y-auto [&>*]:shrink-0 rounded-xl border border-white/10 bg-slate-950/80 p-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marvel-logo.svg" alt="Marvel" className="h-7 w-auto" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Universe map</span>
          <button onClick={() => setMenu(!menu)} aria-label="Toggle controls" className="rounded px-2 text-lg hover:bg-white/10">
            {menu ? '−' : '+'}
          </button>
        </div>
        {!menu && (
          // What is on screen while the controls are folded away. Tap it to bring them back.
          <button onClick={() => setMenu(true)} className="self-start rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            {[table ? 'Table' : dims.toUpperCase(), { web: 'Web', spiral: 'Spiral', layers: 'Layers' }[layout], `${order === 'story' ? 'Story' : 'Release'} Order`].join(' · ')}
          </button>
        )}
        {menu && (
          <>
            <input value={query} onChange={(e) => { setPicked(null); setQuery(e.target.value); }}
              onKeyDown={(e) => e.key === 'Escape' && clear()}
              placeholder="Title, character, actor, team, year…" aria-label="Search the map"
              className="rounded-md border border-white/15 bg-slate-900 px-2 py-1 outline-none focus:border-red-500" />
            <HowTo touch={touch} flat={dims === '2d'} reverse={reverse} onReverse={setReverse} />
            <CharacterMenu graph={graph} cameos={cameos} onPick={pick} />
            {filter && (
              <div className="rounded-md border border-red-600/60 bg-red-950/30 p-2">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">{filter.label}: {filter.titles.size} {filter.titles.size === 1 ? 'title' : 'titles'}</span>
                  <button onClick={clear} aria-label="Clear highlight" className="rounded px-1 hover:bg-white/10">×</button>
                </div>
                {found && found.suggestions.length > 1 && (
                  <div className="mt-1 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
                    {found.suggestions.slice(0, 12).map((x) => (
                      <button key={x.kind + x.key} onClick={() => pick(x.kind, x.key)} className="rounded bg-white/10 px-1.5 text-xs hover:bg-red-600">
                        {x.label} <span className="text-slate-400">{x.kind}</span>
                      </button>
                    ))}
                  </div>
                )}
                <ul className="mt-1 max-h-40 overflow-y-auto">
                  {litTitles.map((n) => (
                    <li key={n.id}>
                      <button onClick={() => setSelected(n.id)} className="w-full truncate rounded px-1 text-left hover:bg-white/10">
                        {n.title} {filter.creditOnly.has(n.id) && <span className="text-xs text-red-400">end credits</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Toggle value={table ? 'table' : dims} onChange={(v) => { setTable(v === 'table'); if (v !== 'table') setDims(v); setSelected(null); }}
              options={[['3d', '3D'], ['2d', '2D'], ['table', 'Table']]} />
            <Toggle value={layout} onChange={setLayout} options={[['web', 'Web'], ['spiral', 'Spiral'], ['layers', 'Layers']]} />
            <p className="text-xs text-slate-400">Number and arrange by</p>
            <Toggle value={order} onChange={chooseOrder} options={[['release', 'Release'], ['story', 'Story']]} />
            <p className="text-xs text-slate-400">Strings</p>
            {(Object.keys(STRINGS) as Kind[]).map((kind) => (
              <label key={kind} className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={on[kind]} onChange={() => toggleString(kind)} className="accent-red-600" />
                <span className="h-1 w-6 rounded" style={{ background: STRINGS[kind].color }} />
                {STRINGS[kind].label}
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-2 border-t border-white/10 pt-2">
              <input type="checkbox" checked={spoilers} onChange={() => setSpoilers(!spoilers)} className="accent-red-600" />
              Show all spoilers
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={cameos} onChange={() => setCameos(!cameos)} className="accent-red-600" />
              Count end-credit appearances
            </label>
            <button onClick={() => { setSelected(null); clear(); frameAll(800); }} className="rounded-md border border-white/15 py-1 hover:bg-white/10">
              Show whole map
            </button>
            <p className="text-xs leading-snug text-slate-500">
              Borders: red film · blue series · purple special · grey other studios. Unofficial fan project, not affiliated with Marvel or Disney.
              Posters and marks belong to their owners; thumbnails load from Wikipedia.
            </p>
          </>
        )}
      </header>

      {(touch || selected || picked) && !table && (
        <button onClick={reset} className={`absolute right-3 top-3 rounded-lg border border-red-500 bg-slate-950/90 px-4 py-2 font-semibold uppercase tracking-wider text-white active:bg-red-600 ${current && !panelClosed ? 'md:right-[21.5rem]' : ''}`}>
          Reset
        </button>
      )}

      {current && (
        <p className="pointer-events-none absolute left-1/2 top-3 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-slate-950/80 px-3 py-1 text-xs text-slate-300 lg:block">
          ← leads here · <span className="font-semibold text-white">{current.title}</span> · leads on → · right-click or Reset to release
        </p>
      )}

      {shown && !panelClosed && <Panel key={shown.id} title={shown} graph={graph} spoilers={spoilers} onPick={setViewing} onCharacter={(id) => pick('character', id)} onClose={() => setPanelClosed(true)} />}
    </main>
  );
}

// 웹을 찾는 손님이 사람, 크롤러, 에이전트로 늘어 왔고 사이트가 손님마다 무엇을 내놓았는지 보여주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "웹을 찾는 손님은 셋이다. 사람은 화면을 보고 누르고, 사이트는 사람을 위해 HTML 화면을 내놓았다. 검색 크롤러는 페이지를 긁어 가서 읽고, 사이트는 크롤러를 위해 robots.txt와 sitemap.xml을 내놓았다. 에이전트는 읽고 행동까지 하며, 사이트는 에이전트를 위해 llms.txt와 에이전트용 기능을 내놓기 시작했다.",
	en: "The web has three kinds of visitors. People look at the screen and click, and sites offered them HTML pages. Search crawlers fetch pages and read them, and sites offered them robots.txt and sitemap.xml. Agents read and also act, and sites have started offering them llms.txt and functions for agents.",
};
const HEAD: Record<Lang, readonly [string, string]> = {
	ko: ["웹을 찾는 손님", "사이트가 내놓은 것"],
	en: ["Web visitors", "What sites offer"],
};

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';

type Chip = { label: string; w: number; mono?: boolean };
type Guest = { name: string; does: string; chips: readonly Chip[]; icon: "person" | "crawler" | "agent" };
const GUESTS: Record<Lang, readonly Guest[]> = {
	ko: [
		{ name: "사람", does: "화면을 보고 누른다", icon: "person", chips: [{ label: "HTML 화면", w: 82 }] },
		{
			name: "검색 크롤러",
			does: "긁어 가서 읽는다",
			icon: "crawler",
			chips: [
				{ label: "robots.txt", w: 92, mono: true },
				{ label: "sitemap.xml", w: 100, mono: true },
			],
		},
		{
			name: "에이전트",
			does: "읽고 행동까지 한다",
			icon: "agent",
			chips: [
				{ label: "llms.txt", w: 78, mono: true },
				{ label: "에이전트용 기능", w: 118 },
			],
		},
	],
	en: [
		{ name: "People", does: "look and click", icon: "person", chips: [{ label: "HTML pages", w: 88 }] },
		{
			name: "Search crawlers",
			does: "fetch and read",
			icon: "crawler",
			chips: [
				{ label: "robots.txt", w: 92, mono: true },
				{ label: "sitemap.xml", w: 100, mono: true },
			],
		},
		{
			name: "Agents",
			does: "read and act",
			icon: "agent",
			chips: [
				{ label: "llms.txt", w: 78, mono: true },
				{ label: "For agents", w: 96 },
			],
		},
	],
};

const CARD_H = 80;
const GAP = 22;
const TOP = 28;

function Icon({ kind, cx, cy, hot }: { kind: "person" | "crawler" | "agent"; cx: number; cy: number; hot: boolean }) {
	const ink = hot ? "var(--accent)" : "var(--foreground)";
	return (
		<g>
			<circle cx={cx} cy={cy} r="17" fill="var(--background)" stroke={hot ? "var(--accent)" : "rgb(var(--gray))"} strokeOpacity={hot ? 0.8 : 0.45} />
			{kind === "person" && (
				<g fill={ink}>
					<circle cx={cx} cy={cy - 5} r="4.5" />
					<path d={`M ${cx - 8} ${cy + 10} a 8 8 0 0 1 16 0 z`} />
				</g>
			)}
			{kind === "crawler" && (
				<g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round">
					<circle cx={cx - 2} cy={cy - 2} r="6" />
					<line x1={cx + 2.5} y1={cy + 2.5} x2={cx + 8} y2={cy + 8} />
				</g>
			)}
			{kind === "agent" && (
				<g stroke={ink} strokeWidth="1.8" fill="none">
					<rect x={cx - 9} y={cy - 6} width="18" height="14" rx="4" />
					<line x1={cx} y1={cy - 6} x2={cx} y2={cy - 10} />
					<circle cx={cx} cy={cy - 11.5} r="1.6" fill={ink} />
					<circle cx={cx - 3.8} cy={cy + 1} r="1.6" fill={ink} stroke="none" />
					<circle cx={cx + 3.8} cy={cy + 1} r="1.6" fill={ink} stroke="none" />
				</g>
			)}
		</g>
	);
}

export default function WebGuestsDiagram({ lang = "ko" }: { lang?: Lang }) {
	const G = GUESTS[lang];
	const height = TOP + G.length * CARD_H + (G.length - 1) * GAP + 8;
	return (
		<svg viewBox={`0 0 360 ${height}`} role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="web-guests-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			<text x="16" y="16" fontSize="12" fontWeight="600" fill="var(--muted-foreground)">
				{HEAD[lang][0]}
			</text>
			<text x="212" y="16" fontSize="12" fontWeight="600" fill="var(--muted-foreground)">
				{HEAD[lang][1]}
			</text>

			{G.map((g, i) => {
				const y = TOP + i * (CARD_H + GAP);
				const hot = g.icon === "agent";
				const chipTop = g.chips.length === 1 ? y + 29 : y + 12;
				return (
					<g key={g.name}>
						<rect
							x="8"
							y={y}
							width="344"
							height={CARD_H}
							rx="10"
							fill={hot ? "var(--secondary)" : "var(--background)"}
							stroke={hot ? "var(--accent)" : "rgb(var(--gray))"}
							strokeOpacity={hot ? 0.8 : 0.4}
							strokeWidth={hot ? 1.6 : 1}
						/>
						<Icon kind={g.icon} cx={34} cy={y + CARD_H / 2} hot={hot} />
						<text x="60" y={y + 34} fontSize="15" fontWeight="700" fill={hot ? "var(--accent)" : "var(--foreground)"}>
							{g.name}
						</text>
						<text x="60" y={y + 55} fontSize="12.5" fill="var(--muted-foreground)">
							{g.does}
						</text>
						<line x1="200" y1={y + 14} x2="200" y2={y + CARD_H - 14} stroke="rgb(var(--gray))" strokeOpacity="0.35" strokeDasharray="3 3" />
						{g.chips.map((ch, j) => (
							<g key={ch.label}>
								<rect
									x="212"
									y={chipTop + j * 32}
									width={ch.w}
									height="24"
									rx="6"
									fill="var(--background)"
									stroke={hot ? "var(--accent)" : "rgb(var(--gray))"}
									strokeOpacity={hot ? 0.7 : 0.45}
								/>
								<text
									x={212 + ch.w / 2}
									y={chipTop + j * 32 + 16.5}
									textAnchor="middle"
									fontSize="12"
									fontFamily={ch.mono ? MONO : undefined}
									fill="var(--foreground)"
								>
									{ch.label}
								</text>
							</g>
						))}
						{i < G.length - 1 && (
							<line
								x1="34"
								y1={y + CARD_H + 3}
								x2="34"
								y2={y + CARD_H + GAP - 4}
								stroke="rgb(var(--gray))"
								strokeWidth="1.5"
								markerEnd="url(#web-guests-arrow)"
							/>
						)}
					</g>
				);
			})}
		</svg>
	);
}

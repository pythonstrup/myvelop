// 사람이 보는 검색 폼과, 브라우저가 같은 화면을 두고 만드는 접근성 트리를 번호로 맞대어 보여주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "위는 사람이 보는 항공권 검색 화면이다. 제목, 출발·도착·날짜 입력칸, 검색 버튼, 그리고 오른쪽 위에 아이콘만 그려진 메뉴 버튼이 있다. 아래는 브라우저가 같은 화면을 두고 함께 만드는 접근성 트리다. document 아래에 heading 항공권 검색, form이 있고, form 아래에 textbox 출발, textbox 도착, textbox 날짜, button 검색이 있다. 마지막으로 이름이 비어 있는 button이 하나 있는데, 아이콘만 그려진 메뉴 버튼이다. 화면 낭독기는 이 트리를 소리로 읽어 준다.",
	en: "Top: the flight search screen people see, with a heading, From, To, and Date fields, a Search button, and an icon-only menu button at the top right. Bottom: the accessibility tree the browser builds from the same screen. Under document are heading Flight search and a form; under the form are textbox From, textbox To, textbox Date, and button Search. Last comes a button with an empty name, which is the icon-only menu button. Screen readers read this tree aloud.",
};

const LABELS = {
	ko: { seen: "사람이 보는 화면", title: "항공권 검색", titleBadgeX: 110, fields: ["출발", "도착", "날짜"], search: "검색", builds: "브라우저가 함께 만든다", tree: "접근성 트리", unnamed: "이름이 비어 있다", reader: "화면 낭독기는 5번을 “검색, 버튼”이라고 소리 내어 읽는다" },
	en: { seen: "What people see", title: "Flight search", titleBadgeX: 136, fields: ["From", "To", "Date"], search: "Search", builds: "The browser builds this too", tree: "Accessibility tree", unnamed: "Empty name", reader: "Screen readers read #5 as “Search, button”" },
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const P = 28; // 화면 그림의 위쪽
const T = 252; // 트리 상자의 위쪽
const ROW = 22;

type Node = { depth: number; role: string; name?: string; badge?: number; unnamed?: boolean };
const treeOf = (lang: Lang): readonly Node[] => {
	const L = LABELS[lang];
	return [
		{ depth: 0, role: "document" },
		{ depth: 1, role: "heading", name: L.title, badge: 1 },
		{ depth: 1, role: "form" },
		{ depth: 2, role: "textbox", name: L.fields[0], badge: 2 },
		{ depth: 2, role: "textbox", name: L.fields[1], badge: 3 },
		{ depth: 2, role: "textbox", name: L.fields[2], badge: 4 },
		{ depth: 2, role: "button", name: L.search, badge: 5 },
		{ depth: 1, role: "button", name: "", badge: 6, unnamed: true },
	];
};

const rowY = (i: number) => T + 24 + i * ROW;

function Badge({ x, y, n }: { x: number; y: number; n: number }) {
	return (
		<g>
			<circle cx={x} cy={y} r="8" fill="var(--accent)" />
			<text x={x} y={y + 3.8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--background)">
				{n}
			</text>
		</g>
	);
}

export default function AccessibilityTreeDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = LABELS[lang];
	const TREE = treeOf(lang);
	const field = { fill: "var(--background)", stroke: "rgb(var(--gray))", strokeOpacity: 0.5 } as const;
	const line = { stroke: "rgb(var(--gray))", strokeOpacity: 0.6, strokeWidth: 1.2 } as const;
	const x = (depth: number) => 20 + depth * 24;
	const footY = T + TREE.length * ROW + 46;
	return (
		<svg viewBox={`0 0 360 ${footY + 12}`} role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="a11y-tree-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 사람이 보는 화면 */}
			<text x="8" y="16" fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.seen}
			</text>
			<rect x="8" y={P} width="344" height="164" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<text x="20" y={P + 28} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.title}
			</text>
			<Badge x={L.titleBadgeX} y={P + 23} n={1} />
			<rect x="306" y={P + 11} width="30" height="24" rx="5" {...field} />
			{[0, 1, 2].map((k) => (
				<line key={k} x1="314" y1={P + 18 + k * 5} x2="328" y2={P + 18 + k * 5} stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round" />
			))}
			<Badge x={336} y={P + 11} n={6} />
			{L.fields.map((label, i) => (
				<g key={label}>
					<text x="20" y={P + 63 + i * 30} fontSize="12" fill="var(--muted-foreground)">
						{label}
					</text>
					<rect x="58" y={P + 48 + i * 30} width="278" height="22" rx="5" {...field} />
					<Badge x={336} y={P + 48 + i * 30} n={2 + i} />
				</g>
			))}
			<rect x="266" y={P + 134} width="70" height="22" rx="5" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.6" />
			<text x="301" y={P + 149} textAnchor="middle" fontSize="12" fill="var(--accent)">
				{L.search}
			</text>
			<Badge x={336} y={P + 134} n={5} />

			<line x1="180" y1={P + 170} x2="180" y2={T - 22} stroke="rgb(var(--gray))" strokeWidth="1.5" markerEnd="url(#a11y-tree-arrow)" />
			<text x="190" y={P + 190} fontSize="11.5" fill="var(--muted-foreground)">
				{L.builds}
			</text>

			{/* 접근성 트리 */}
			<text x="8" y={T - 8} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.tree}
			</text>
			<rect x="8" y={T} width="344" height={TREE.length * ROW + 14} rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			{/* document 아래와 form 아래의 가지 */}
			<line x1={x(0) + 6} y1={rowY(0) + 5} x2={x(0) + 6} y2={rowY(7) - 4} {...line} />
			<line x1={x(1) + 6} y1={rowY(2) + 5} x2={x(1) + 6} y2={rowY(6) - 4} {...line} />
			{TREE.map((n, i) =>
				n.depth === 0 ? null : <line key={`b${i}`} x1={x(n.depth - 1) + 6} y1={rowY(i) - 4} x2={x(n.depth) - 3} y2={rowY(i) - 4} {...line} />,
			)}
			{TREE.map((n, i) => (
				<g key={`n${i}`}>
					<text x={x(n.depth)} y={rowY(i)} fontSize="12" fontFamily={MONO}>
						<tspan fill={n.unnamed ? "var(--destructive)" : "var(--accent)"}>{n.role}</tspan>
						{n.name !== undefined && <tspan fill="var(--foreground)">{` "${n.name}"`}</tspan>}
					</text>
					{n.unnamed && (
						<text x="318" y={rowY(i)} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--destructive)">
							{L.unnamed}
						</text>
					)}
					{n.badge && <Badge x={336} y={rowY(i) - 4} n={n.badge} />}
				</g>
			))}

			{/* 화면 낭독기 */}
			<g transform={`translate(14 ${footY - 11})`} fill="var(--muted-foreground)" stroke="var(--muted-foreground)">
				<path d="M 0 5 H 4 L 9 1 V 15 L 4 11 H 0 Z" stroke="none" />
				<path d="M 12 5 Q 15 8 12 11 M 14.5 2.5 Q 19.5 8 14.5 13.5" fill="none" strokeWidth="1.3" strokeLinecap="round" />
			</g>
			<text x="40" y={footY} fontSize="12" fill="var(--muted-foreground)">
				{L.reader}
			</text>
		</svg>
	);
}

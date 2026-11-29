// 서문에서 사이트가 내밀던 기능 카드가 MCP의 도구 정의(JSON)에서 어느 필드가 되는지 번호로 짝지어 보여주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "위는 서문에서 본 기능 카드다. 이름은 항공편 검색, 설명은 항공편을 찾는다, 넣는 값은 출발지, 도착지, 날짜, 돌려주는 값은 항공편 목록이다. 아래는 같은 카드를 MCP의 도구 정의로 쓴 JSON이다. 이름은 name, 설명은 description, 넣는 값은 inputSchema, 돌려주는 값은 outputSchema가 된다. inputSchema에는 from, to, date 세 값이 문자열이고 모두 필수라고 적혀 있다.",
	en: "Top: the function card from the intro. Its name is Search flights, its description is Finds flights, its input is from, to, and date, and it returns a flight list. Bottom: the same card written as an MCP tool definition in JSON. The name becomes name, the description becomes description, the input becomes inputSchema, and the return value becomes outputSchema. The inputSchema says from, to, and date are strings and all required.",
};
const T = {
	ko: { card: "서문의 기능 카드", arrow: "MCP의 도구 정의로 쓰면", rows: [["", "항공편 검색"], ["설명", "항공편을 찾는다"], ["넣는 값", "출발지, 도착지, 날짜"], ["돌려주는 값", "항공편 목록"]], desc: "항공편을 찾는다" },
	en: { card: "The function card from the intro", arrow: "As an MCP tool definition", rows: [["", "Search flights"], ["Description", "Finds flights"], ["Input", "from, to, date"], ["Returns", "flight list"]], desc: "Finds flights" },
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const C = 28; // 카드 위쪽
const J = 210; // JSON 상자 위쪽
const LH = 18;

const jsonLines = (desc: string): readonly { text: string; badge?: number }[] => [
	{ text: "{" },
	{ text: '  "name": "search_flights",', badge: 1 },
	{ text: `  "description": "${desc}",`, badge: 2 },
	{ text: '  "inputSchema": {', badge: 3 },
	{ text: '    "type": "object",' },
	{ text: '    "properties": {' },
	{ text: '      "from": { "type": "string" },' },
	{ text: '      "to": { "type": "string" },' },
	{ text: '      "date": { "type": "string" }' },
	{ text: "    }," },
	{ text: '    "required": ["from", "to", "date"]' },
	{ text: "  }," },
	{ text: '  "outputSchema": { … }', badge: 4 },
	{ text: "}" },
];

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

export default function ToolCardDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const JSON_LINES = jsonLines(L.desc);
	const lineY = (i: number) => J + 22 + i * LH;
	const CARD_ROWS = L.rows.map(([label, value], i) => ({ label, value, badge: i + 1, title: i === 0 }));
	return (
		<svg viewBox={`0 0 360 ${J + JSON_LINES.length * LH + 36}`} role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="tool-card-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 서문의 기능 카드 */}
			<text x="8" y="16" fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.card}
			</text>
			<rect x="8" y={C} width="344" height="124" rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.75" />
			{CARD_ROWS.map((r, i) => {
				const y = C + 26 + i * 27;
				return (
					<g key={r.badge}>
						{r.label && (
							<text x="22" y={y} fontSize="12" fill="var(--muted-foreground)">
								{r.label}
							</text>
						)}
						<text
							x={r.label ? 112 : 22}
							y={y}
							fontSize={r.title ? 14.5 : 12.5}
							fontWeight={r.title ? 700 : 500}
							fill={r.title || r.label ? "var(--foreground)" : "var(--muted-foreground)"}
						>
							{r.value}
						</text>
						<Badge x={336} y={y - 4.5} n={r.badge} />
					</g>
				);
			})}

			<line x1="180" y1={C + 130} x2="180" y2={J - 26} stroke="rgb(var(--gray))" strokeWidth="1.5" markerEnd="url(#tool-card-arrow)" />
			<text x="190" y={C + 150} fontSize="11.5" fill="var(--muted-foreground)">
				{L.arrow}
			</text>

			{/* MCP 도구 정의 */}
			<rect x="8" y={J} width="344" height={JSON_LINES.length * LH + 18} rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			{/* inputSchema 덩어리를 묶는 띠 */}
			<rect x="14" y={lineY(3) - 13} width="310" height={LH * 9} rx="5" fill="var(--secondary)" fillOpacity="0.6" />
			{JSON_LINES.map((l, i) => (
				<g key={i}>
					{l.badge && l.badge !== 3 && <rect x="14" y={lineY(i) - 13} width="310" height={LH} rx="5" fill="var(--secondary)" fillOpacity="0.6" />}
					<text x="20" y={lineY(i)} fontSize="11.5" fontFamily={MONO} fill="var(--foreground)" xmlSpace="preserve" style={{ whiteSpace: "pre" }}>
						{l.text}
					</text>
					{l.badge && <Badge x={336} y={lineY(i) - 4} n={l.badge} />}
				</g>
			))}
		</svg>
	);
}

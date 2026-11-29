// MCP로 도구를 부르는 것과 A2A로 다른 에이전트에게 일을 맡기는 것을 견주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "위는 MCP다. 에이전트가 항공편 검색 도구를 부르면 도구는 시킨 일만 하고 결과를 돌려준다. 아래는 A2A다. 사용자의 여행 비서 에이전트가 항공사 에이전트의 에이전트 카드를 읽고, '다음 주 금요일 제주행 중 가장 싼 편으로 잡아 줘'라는 일을 통째로 맡긴다. 항공사 에이전트는 스스로 판단하며 일을 처리하고 결과를 알려 준다.",
	en: "Top: MCP. When an agent calls the Search flights tool, the tool does only what it is told and returns the result. Bottom: A2A. The user's assistant agent reads the airline agent's Agent Card and hands off the whole job: 'Book the cheapest flight to Jeju next Friday'. The airline agent works through it on its own judgment and reports back.",
};
const T = {
	ko: { mcpTitle: "MCP — 도구를 부른다", agent: "에이전트", passes: "값을 넣어 부른다", tool: "항공편 검색", toolSub: "도구 · 시킨 일만 한다", a2aTitle: "A2A — 다른 에이전트에게 맡긴다", card: "에이전트 카드", assistant: "여행 비서", assistantSub: "사용자의 에이전트", airline: "항공사 에이전트", delegates: "일을 통째로 맡긴다", reports: "알아서 처리하고 알린다", quote: "“다음 주 금요일 제주행 중 가장 싼 편으로 잡아 줘”" },
	en: { mcpTitle: "MCP — calls a tool", agent: "Agent", passes: "passes inputs", tool: "Search flights", toolSub: "tool · only as told", a2aTitle: "A2A — hands work to another agent", card: "Agent Card", assistant: "Assistant", assistantSub: "the user's agent", airline: "Airline agent", delegates: "delegates", reports: "reports back", quote: "“Book the cheapest flight to Jeju next Friday”" },
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const A = 0;
const B = 118;

function Box({ x, y, w, h, title, sub, hot = false }: { x: number; y: number; w: number; h: number; title: string; sub?: string; hot?: boolean }) {
	return (
		<g>
			<rect x={x} y={y} width={w} height={h} rx="8" fill={hot ? "var(--secondary)" : "var(--background)"} stroke={hot ? "var(--accent)" : "rgb(var(--gray))"} strokeOpacity={hot ? 0.75 : 0.45} />
			<text x={x + w / 2} y={sub ? y + h / 2 - 3 : y + h / 2 + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--foreground)">
				{title}
			</text>
			{sub && (
				<text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
					{sub}
				</text>
			)}
		</g>
	);
}

export default function A2aDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const arrow = { stroke: "rgb(var(--gray))", strokeWidth: 1.5, markerEnd: "url(#a2a-arrow)" } as const;
	return (
		<svg viewBox="0 0 360 312" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="a2a-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* MCP */}
			<text x="8" y={A + 16} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.mcpTitle}
			</text>
			<Box x={8} y={A + 32} w={120} h={50} title={L.agent} />
			<line x1="130" y1={A + 57} x2="226" y2={A + 57} {...arrow} />
			<text x="178" y={A + 49} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.passes}
			</text>
			<rect x="230" y={A + 32} width="122" height="50" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" strokeDasharray="4 3" />
			<text x="291" y={A + 54} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--foreground)">
				{L.tool}
			</text>
			<text x="291" y={A + 71} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.toolSub}
			</text>

			{/* A2A */}
			<text x="8" y={B + 16} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.a2aTitle}
			</text>
			<rect x="174" y={B + 30} width="178" height="40" rx="6" fill="var(--background)" stroke="var(--accent)" strokeOpacity="0.7" />
			<text x="263" y={B + 46} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)">
				{L.card}
			</text>
			<text x="263" y={B + 62} textAnchor="middle" fontSize="9.5" fontFamily={MONO} fill="var(--muted-foreground)">
				/.well-known/agent-card.json
			</text>
			<line x1="291" y1={B + 72} x2="291" y2={B + 86} stroke="var(--accent)" strokeOpacity="0.7" strokeDasharray="3 3" />
			<Box x={8} y={B + 90} w={120} h={56} title={L.assistant} sub={L.assistantSub} hot />
			<Box x={230} y={B + 90} w={122} h={56} title={L.airline} sub="air.example" hot />
			<line x1="130" y1={B + 108} x2="226" y2={B + 108} {...arrow} />
			<line x1="226" y1={B + 130} x2="130" y2={B + 130} {...arrow} />
			<text x="178" y={B + 101} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.delegates}
			</text>
			<text x="178" y={B + 145} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.reports}
			</text>
			<rect x="8" y={B + 160} width="344" height="30" rx="15" fill="var(--secondary)" fillOpacity="0.6" />
			<text x="180" y={B + 179.5} textAnchor="middle" fontSize="12" fill="var(--foreground)">
				{L.quote}
			</text>
		</svg>
	);
}

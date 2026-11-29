// 사람은 채팅 화면으로, 에이전트는 MCP의 ask로 같은 NLWeb 창구에 묻고, NLWeb이 사이트의 Schema.org 데이터로 답을 만드는 흐름.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "가상의 항공권 사이트 air.example에 NLWeb을 붙인 모습. 사람은 사이트의 채팅 화면으로, 에이전트는 MCP의 ask 호출로 같은 창구에 '반려견을 데리고 탈 수 있나요?'라고 묻는다. NLWeb은 먼저 사이트가 이미 내놓은 Schema.org와 RSS 데이터에서 관련 항목을 찾고, 다음으로 LLM이 찾은 항목으로 답을 만든다. 에이전트는 답을 Schema.org 형식의 JSON으로 받는다.",
	en: "NLWeb added to the fictional airline site air.example. People ask through the site's chat UI, and agents call ask over MCP, both at the same endpoint: 'Can I bring my dog on board?'. NLWeb first finds related items in the Schema.org and RSS data the site already publishes, then an LLM writes the answer from those items. The agent receives the answer as JSON in Schema.org format.",
};
const T = {
	ko: {
		people: ["사람", "사이트의 채팅 화면"],
		agent: ["에이전트", "MCP로 ask 호출"],
		same: "같은 창구",
		box: "air.example의 NLWeb",
		question: "“반려견을 데리고 탈 수 있나요?”",
		steps: [
			["1", "사이트가 이미 내놓은 Schema.org·RSS 데이터에서", "관련 항목을 찾는다"],
			["2", "LLM이 찾은 항목으로 답을 만든다", ""],
		],
		gets: "에이전트가 받는 답",
		format: "Schema.org 형식 JSON",
		name: "반려견 동반 탑승",
	},
	en: {
		people: ["People", "the site's chat UI"],
		agent: ["Agent", "calls ask over MCP"],
		same: "Same endpoint",
		box: "air.example's NLWeb",
		question: "“Can I bring my dog on board?”",
		steps: [
			["1", "Find related items in the site's existing", "Schema.org and RSS data"],
			["2", "An LLM writes the answer from those items", ""],
		],
		gets: "What the agent gets",
		format: "JSON in Schema.org format",
		name: "Traveling with a dog",
	},
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const N = 96; // NLWeb 상자 위쪽
const J = 270; // 답 상자 위쪽

function Asker({ x, title, sub }: { x: number; title: string; sub: string }) {
	return (
		<g>
			<rect x={x} y="8" width="164" height="50" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<text x={x + 82} y="30" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="var(--foreground)">
				{title}
			</text>
			<text x={x + 82} y="48" textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{sub}
			</text>
		</g>
	);
}

export default function NlwebDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const arrow = { stroke: "rgb(var(--gray))", strokeWidth: 1.5, markerEnd: "url(#nlweb-arrow)" } as const;
	return (
		<svg viewBox="0 0 360 396" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="nlweb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			<Asker x={8} title={L.people[0]} sub={L.people[1]} />
			<Asker x={188} title={L.agent[0]} sub={L.agent[1]} />
			<line x1="90" y1="60" x2="150" y2={N - 4} {...arrow} />
			<line x1="270" y1="60" x2="210" y2={N - 4} {...arrow} />
			<text x="180" y="78" textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{L.same}
			</text>

			{/* NLWeb */}
			<rect x="8" y={N} width="344" height="148" rx="10" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.75" />
			<text x="20" y={N + 22} fontSize="13.5" fontWeight="700" fill="var(--accent)">
				{L.box}
			</text>
			<rect x="20" y={N + 34} width="320" height="26" rx="13" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<text x="180" y={N + 51.5} textAnchor="middle" fontSize="12.5" fill="var(--foreground)">
				{L.question}
			</text>
			{L.steps.map(([n, a, b], i) => (
				<g key={n}>
					<circle cx="30" cy={N + 80 + i * 38} r="8" fill="var(--accent)" />
					<text x="30" y={N + 83.8 + i * 38} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--background)">
						{n}
					</text>
					<text x="46" y={N + 84 + i * 38} fontSize="12" fill="var(--foreground)">
						{a}
					</text>
					{b && (
						<text x="46" y={N + 100 + i * 38} fontSize="12" fill="var(--foreground)">
							{b}
						</text>
					)}
				</g>
			))}

			<line x1="180" y1={N + 150} x2="180" y2={J - 4} {...arrow} />
			<text x="172" y={N + 166} textAnchor="end" fontSize="11.5" fill="var(--muted-foreground)">
				{L.gets}
			</text>
			<text x="188" y={N + 166} fontSize="11.5" fill="var(--muted-foreground)">
				{L.format}
			</text>

			{/* 답 */}
			<rect x="8" y={J} width="344" height="118" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<g fontSize="11.5" fontFamily={MONO} fill="var(--foreground)">
				<text x="20" y={J + 24}>
					{"{"}
				</text>
				<text x="34" y={J + 44}>
					<tspan fill="var(--accent)">"@type"</tspan>: "Question",
				</text>
				<text x="34" y={J + 64}>
					<tspan fill="var(--accent)">"name"</tspan>: "{L.name}",
				</text>
				<text x="34" y={J + 84}>
					<tspan fill="var(--accent)">"acceptedAnswer"</tspan>: {"{ … }"}
				</text>
				<text x="20" y={J + 104}>
					{"}"}
				</text>
			</g>
		</svg>
	);
}

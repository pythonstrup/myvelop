// 사이트가 에이전트에게 건넬 것을 읽을 거리(내용)와 쓸 거리(기능)로 나누고, 각각을 건네는 방법을 잇는 정적 그림.
// focus로 지금 절에서 다루는 쪽을 강조한다.
type Focus = "content" | "function";
type Lang = "ko" | "en";
const ARIA_BASE: Record<Lang, string> = {
	ko: "가상의 항공권 사이트 air.example이 에이전트에게 건넬 것은 두 가지다. 왼쪽은 읽을 거리인 내용으로 수하물 규정, 환불 안내, 자주 묻는 질문이 있고, llms.txt와 NLWeb으로 건넨다. 오른쪽은 쓸 거리인 기능으로 항공편 검색, 예약, 예약 취소가 있고, WebMCP와 MCP 서버로 건넨다.",
	en: "The fictional airline site air.example has two things to hand to agents. On the left is content to read, such as baggage rules, a refund policy, and an FAQ, handed over through llms.txt and NLWeb. On the right are functions to use, such as searching flights, booking, and cancelling a booking, handed over through WebMCP and MCP servers.",
};
const ARIA_FOCUS: Record<Lang, Record<Focus, string>> = {
	ko: { content: " 왼쪽 내용이 강조되어 있다.", function: " 오른쪽 기능이 강조되어 있다." },
	en: { content: " The content side on the left is highlighted.", function: " The functions side on the right is highlighted." },
};

type Col = { x: number; title: string; sub: string; subX: number; items: readonly string[]; ways: string; kind: "doc" | "action" };
const COLS: Record<Lang, readonly Col[]> = {
	ko: [
		{ x: 16, title: "내용", sub: "읽을 거리", subX: 50, items: ["수하물 규정", "환불 안내", "자주 묻는 질문"], ways: "llms.txt · NLWeb", kind: "doc" },
		{ x: 188, title: "기능", sub: "쓸 거리", subX: 50, items: ["항공편 검색", "예약", "예약 취소"], ways: "WebMCP · MCP 서버", kind: "action" },
	],
	en: [
		{ x: 16, title: "Content", sub: "to read", subX: 82, items: ["Baggage rules", "Refund policy", "FAQ"], ways: "llms.txt · NLWeb", kind: "doc" },
		{ x: 188, title: "Functions", sub: "to use", subX: 96, items: ["Search flights", "Book", "Cancel booking"], ways: "WebMCP · MCP server", kind: "action" },
	],
};
const W = 156;

function Glyph({ kind, x, y, color }: { kind: "doc" | "action"; x: number; y: number; color: string }) {
	if (kind === "doc")
		return (
			<g fill="none" stroke={color} strokeWidth="1.3">
				<path d={`M ${x} ${y - 7} h 7 l 3 3 v 11 h -10 z`} />
				<line x1={x + 2.5} y1={y - 1} x2={x + 7.5} y2={y - 1} />
				<line x1={x + 2.5} y1={y + 2.5} x2={x + 7.5} y2={y + 2.5} />
			</g>
		);
	return (
		<g fill="none" stroke={color} strokeWidth="1.3">
			<rect x={x} y={y - 6} width="11" height="12" rx="3" />
			<path d={`M ${x + 4} ${y - 2.5} l 4 2.5 l -4 2.5 z`} fill={color} stroke="none" />
		</g>
	);
}

export default function ContentVsFunctionDiagram({ focus = "content", lang = "ko" }: { focus?: Focus; lang?: Lang }) {
	return (
		<svg viewBox="0 0 360 234" role="img" aria-label={ARIA_BASE[lang] + ARIA_FOCUS[lang][focus]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="cvf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>
			<rect x="4" y="4" width="352" height="172" rx="10" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<text x="16" y="24" fontSize="12" fontWeight="600" fill="var(--muted-foreground)" fontFamily='ui-monospace, SFMono-Regular, Menlo, monospace'>
				air.example
			</text>
			{COLS[lang].map((col) => {
				const hot = (col.kind === "doc") === (focus === "content");
				const ink = hot ? "var(--accent)" : "var(--foreground)";
				const cx = col.x + W / 2;
				return (
					<g key={col.title}>
						<rect
							x={col.x}
							y="36"
							width={W}
							height="128"
							rx="8"
							fill={hot ? "var(--secondary)" : "var(--background)"}
							stroke={hot ? "var(--accent)" : "rgb(var(--gray))"}
							strokeOpacity={hot ? 0.75 : 0.45}
						/>
						<text x={col.x + 12} y="60" fontSize="15" fontWeight="700" fill={ink}>
							{col.title}
						</text>
						<text x={col.x + col.subX} y="60" fontSize="12" fill="var(--muted-foreground)">
							{col.sub}
						</text>
						{col.items.map((it, i) => (
							<g key={it}>
								<Glyph kind={col.kind} x={col.x + 14} y={86 + i * 26} color={ink} />
								<text x={col.x + 34} y={90 + i * 26} fontSize="13" fill="var(--foreground)">
									{it}
								</text>
							</g>
						))}
						<line x1={cx} y1="168" x2={cx} y2="194" stroke="rgb(var(--gray))" strokeWidth="1.5" markerEnd="url(#cvf-arrow)" />
						<rect x={col.x + 6} y="200" width={W - 12} height="28" rx="14" fill="var(--background)" stroke={hot ? "var(--accent)" : "rgb(var(--gray))"} strokeOpacity={hot ? 0.8 : 0.5} />
						<text x={cx} y="218.5" textAnchor="middle" fontSize="12.5" fontWeight="600" fill={ink}>
							{col.ways}
						</text>
					</g>
				);
			})}
		</svg>
	);
}

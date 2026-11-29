// 같은 사이트를 사람용 HTML 페이지로 읽을 때와 llms.txt로 읽을 때를 견주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "위는 사람용 HTML 페이지로, 메뉴, 배너, 광고, 팝업, 푸터, 스크립트 사이에 수하물 규정 본문이 조금 들어 있다. 에이전트는 이 모두를 읽어야 본문에 닿는다. 아래는 같은 사이트가 내놓은 llms.txt로, 제목 air.example, 한 줄 요약, 안내 소제목 아래에 수하물 규정, 환불 규정, 예약 방법 페이지로 가는 링크와 짧은 설명이 마크다운으로 적혀 있다.",
	en: "Top: an HTML page for people, where a little baggage-rules content sits among a menu, a banner, an ad, a popup, a footer, and scripts. The agent has to read all of it to reach the content. Bottom: the llms.txt the same site offers, written in Markdown: the title air.example, a one-line summary, and under a Guides heading, links to the baggage, refund, and booking pages with short notes.",
};
const T = {
	ko: { page: "사람용 HTML 페이지", menu: "메뉴", banner: "배너", body: "수하물 규정", need: "에이전트가 필요한 건 여기", ad: "광고", popup: "앱 설치 팝업", footer: "푸터", arrow: "같은 사이트가 내놓은 안내문", summary: "> 국내선 항공권을 검색하고 예약하는 사이트", section: "## 안내" },
	en: { page: "HTML page for people", menu: "Menu", banner: "Banner", body: "Baggage rules", need: "What the agent needs", ad: "Ad", popup: "App install popup", footer: "Footer", arrow: "Summary from the same site", summary: "> Search and book domestic flights", section: "## Guides" },
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const A = 26;
const B = 292;

const LINKS = {
	ko: [
		{ name: "수하물 규정", path: "baggage", note: "좌석 등급별 무료 수하물 무게" },
		{ name: "환불 규정", path: "refund", note: "출발 전후 취소 수수료" },
		{ name: "예약 방법", path: "booking", note: "검색부터 결제까지" },
	],
	en: [
		{ name: "Baggage", path: "baggage", note: "Free baggage allowance by class" },
		{ name: "Refunds", path: "refund", note: "Cancellation fees before/after departure" },
		{ name: "Booking", path: "booking", note: "From search to payment" },
	],
} as const;

export default function LlmsTxtDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const block = { fill: "rgb(var(--gray))", fillOpacity: 0.12, stroke: "rgb(var(--gray))", strokeOpacity: 0.35 } as const;
	const label = { fontSize: 11, fill: "var(--muted-foreground)", textAnchor: "middle" as const };
	return (
		<svg viewBox="0 0 360 516" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="llms-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 사람용 HTML 페이지 */}
			<text x="8" y="16" fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.page}
			</text>
			<rect x="8" y={A} width="344" height="198" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<rect x="16" y={A + 8} width="328" height="20" rx="4" {...block} />
			<text x="180" y={A + 22} {...label}>
				{L.menu}
			</text>
			<rect x="16" y={A + 34} width="328" height="40" rx="4" {...block} />
			<text x="180" y={A + 58} {...label}>
				{L.banner}
			</text>
			<rect x="16" y={A + 80} width="196" height="64" rx="4" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.8" strokeWidth="1.5" />
			<text x="114" y={A + 104} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--accent)">
				{L.body}
			</text>
			<text x="114" y={A + 124} textAnchor="middle" fontSize="11" fill="var(--accent)">
				{L.need}
			</text>
			<rect x="218" y={A + 80} width="126" height="30" rx="4" {...block} />
			<text x="281" y={A + 99} {...label}>
				{L.ad}
			</text>
			<rect x="218" y={A + 114} width="126" height="30" rx="4" {...block} />
			<text x="281" y={A + 133} {...label}>
				{L.popup}
			</text>
			<rect x="16" y={A + 150} width="328" height="18" rx="4" {...block} />
			<text x="180" y={A + 163} {...label}>
				{L.footer}
			</text>
			<text x="16" y={A + 186} fontSize="10.5" fontFamily={MONO} fill="var(--muted-foreground)" fillOpacity="0.8">
				{"<script src=…> <script src=…> <script src=…>"}
			</text>

			<line x1="180" y1={A + 204} x2="180" y2={B - 26} stroke="rgb(var(--gray))" strokeWidth="1.5" markerEnd="url(#llms-arrow)" />
			<text x="190" y={A + 236} fontSize="11.5" fill="var(--muted-foreground)">
				{L.arrow}
			</text>

			{/* llms.txt */}
			<text x="8" y={B - 8} fontSize="14" fontWeight="700" fontFamily={MONO} fill="var(--foreground)">
				/llms.txt
			</text>
			<rect x="8" y={B} width="344" height="218" rx="8" fill="var(--background)" stroke="var(--accent)" strokeOpacity="0.6" />
			<g fontSize="11.5" fontFamily={MONO}>
				<text x="20" y={B + 24} fill="var(--accent)" fontWeight="700">
					# air.example
				</text>
				<text x="20" y={B + 48} fill="var(--muted-foreground)">
					{L.summary}
				</text>
				<text x="20" y={B + 74} fill="var(--accent)" fontWeight="700">
					{L.section}
				</text>
				{LINKS[lang].map((l, i) => (
					<g key={l.path}>
						<text x="20" y={B + 98 + i * 40} fill="var(--foreground)">
							- [{l.name}](https://air.example/{l.path}.md)
						</text>
						<text x="34" y={B + 116 + i * 40} fill="var(--muted-foreground)">
							: {l.note}
						</text>
					</g>
				))}
			</g>
		</svg>
	);
}

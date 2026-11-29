// 같은 항공편 검색 기능을 서버에 두는 MCP 서버와 웹 페이지에 두는 WebMCP가 에이전트와 어떤 길로 이어지는지 견주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "위는 MCP 서버 방식이다. 에이전트가 인터넷 너머 air.example의 MCP 주소에 바로 붙어 항공편 검색 도구를 부른다. 브라우저가 없어도 되고, 사용자의 로그인은 OAuth로 따로 받는다. 아래는 WebMCP 방식이다. 사용자가 연 브라우저 탭 안에 air.example 페이지와 에이전트가 함께 있고, 에이전트는 페이지의 자바스크립트가 등록한 항공편 검색 도구를 부른다. 도구는 사이트 서버의 기존 API를 부른다. 로그인 상태를 그대로 쓰고, 사용자가 화면에서 지켜본다.",
	en: "Top: the MCP server approach. The agent connects directly over the internet to air.example's MCP address and calls the Search flights tool. No browser is needed, and the user's login is obtained separately through OAuth. Bottom: the WebMCP approach. The air.example page and the agent sit together in a browser tab the user opened, and the agent calls the Search flights tool that the page's JavaScript registered. The tool calls the site's existing server API. It uses the existing login session, and the user watches on screen.",
};
const T = {
	ko: {
		tool: "항공편 검색",
		chipW: 90,
		mcpTitle: "MCP 서버 — 기능을 서버에 둔다",
		agent: "에이전트",
		anywhere: "어디서든",
		direct: "인터넷으로 바로",
		mcpNotes: ["브라우저가 없어도 된다", "사용자 로그인은 OAuth로 따로 받는다"],
		webTitle: "WebMCP — 기능을 웹 페이지에 둔다",
		tab: "사용자가 연 브라우저 탭",
		inBrowser: "브라우저 안",
		pageJs: "페이지의 자바스크립트",
		api: "서버 API",
		existing: "원래 있던 것",
		webNotes: ["사용자가 연 탭 안에서 돈다", "로그인 상태를 그대로 쓴다", "사용자가 화면에서 지켜본다"],
	},
	en: {
		tool: "Search flights",
		chipW: 100,
		mcpTitle: "MCP server — functions on the server",
		agent: "Agent",
		anywhere: "anywhere",
		direct: "directly",
		mcpNotes: ["No browser needed", "User login handled separately via OAuth"],
		webTitle: "WebMCP — functions on the web page",
		tab: "The user's browser tab",
		inBrowser: "in browser",
		pageJs: "page JavaScript",
		api: "Server API",
		existing: "already exists",
		webNotes: ["Runs in the tab the user opened", "Uses the existing login session", "The user watches on screen"],
	},
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const A = 0;
const B = 196;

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

function Chip({ cx, y, w, label }: { cx: number; y: number; w: number; label: string }) {
	const x = cx - w / 2;
	return (
		<g>
			<rect x={x} y={y} width={w} height="22" rx="11" fill="var(--background)" stroke="var(--accent)" strokeOpacity="0.8" />
			<text x={x + w / 2} y={y + 15} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--accent)">
				{label}
			</text>
		</g>
	);
}

function Notes({ y, lines }: { y: number; lines: readonly string[] }) {
	return (
		<g>
			{lines.map((l, i) => (
				<text key={l} x="16" y={y + i * 19} fontSize="12" fill="var(--muted-foreground)">
					· {l}
				</text>
			))}
		</g>
	);
}

export default function ServerVsPageDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const arrow = { stroke: "rgb(var(--gray))", strokeWidth: 1.5, markerEnd: "url(#svp-arrow)" } as const;
	return (
		<svg viewBox="0 0 360 418" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="svp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* MCP 서버 */}
			<text x="8" y={A + 16} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.mcpTitle}
			</text>
			<Box x={8} y={A + 44} w={100} h={50} title={L.agent} sub={L.anywhere} />
			<line x1="110" y1={A + 69} x2="206" y2={A + 69} {...arrow} />
			<text x="158" y={A + 61} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.direct}
			</text>
			<rect x="210" y={A + 30} width="142" height="78" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<text x="281" y={A + 50} textAnchor="middle" fontSize="11.5" fontFamily={MONO} fill="var(--foreground)">
				air.example/mcp
			</text>
			<Chip cx={281} y={A + 66} w={L.chipW} label={L.tool} />
			<Notes y={A + 134} lines={L.mcpNotes} />

			{/* WebMCP */}
			<text x="8" y={B + 16} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.webTitle}
			</text>
			<rect x="8" y={B + 28} width="234" height="112" rx="10" fill="none" stroke="rgb(var(--gray))" strokeOpacity="0.6" strokeDasharray="5 4" />
			<text x="18" y={B + 44} fontSize="11" fill="var(--muted-foreground)">
				{L.tab}
			</text>
			<Box x={18} y={B + 62} w={84} h={50} title={L.agent} sub={L.inBrowser} />
			<line x1="104" y1={B + 87} x2="124" y2={B + 87} {...arrow} />
			<rect x="128" y={B + 52} width="104" height="78" rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.6" />
			<text x="180" y={B + 70} textAnchor="middle" fontSize="11.5" fontFamily={MONO} fill="var(--foreground)">
				air.example
			</text>
			<Chip cx={180} y={B + 78} w={L.chipW} label={L.tool} />
			<text x="180" y={B + 119} textAnchor="middle" fontSize="10.5" fill="var(--muted-foreground)">
				{L.pageJs}
			</text>
			<line x1="234" y1={B + 91} x2="256" y2={B + 91} {...arrow} />
			<Box x={260} y={B + 66} w={92} h={50} title={L.api} sub={L.existing} />
			<Notes y={B + 164} lines={L.webNotes} />
		</svg>
	);
}

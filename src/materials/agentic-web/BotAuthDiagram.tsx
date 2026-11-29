// Web Bot Auth에서 에이전트가 요청에 서명하고, 사이트가 운영사의 공개 키로 서명을 확인하는 세 단계를 보여주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "Web Bot Auth의 세 단계. 첫째, agent.example이 운영하는 에이전트가 air.example에 요청을 보내면서 보낸 곳을 밝히는 Signature-Agent 헤더와, 비밀 키로 만든 서명을 담은 Signature 헤더를 붙인다. 둘째, air.example은 agent.example이 공개해 둔 공개 키 목록을 /.well-known/http-message-signatures-directory에서 가져온다. 셋째, 공개 키로 서명이 맞는지 확인하고, 맞으면 이 요청을 agent.example의 에이전트가 보냈다고 믿는다.",
	en: "The three steps of Web Bot Auth. First, an agent run by agent.example sends a request to air.example with a Signature-Agent header naming the sender and a Signature header carrying a signature made with its private key. Second, air.example fetches the public keys agent.example publishes at /.well-known/http-message-signatures-directory. Third, it checks the signature with the public key, and if it is valid, trusts that agent.example's agent sent the request.",
};
const T = {
	ko: { agent: "에이전트", site: "사이트", request: "에이전트가 보낸 요청", fetch: "보낸 곳의 공개 키를 가져온다", keys: "agent.example이 공개한 공개 키 목록", valid: "서명이 맞다 → agent.example의 에이전트다", sig: "비밀 키로 만든 서명" },
	en: { agent: "Agent", site: "Site", request: "Request from the agent", fetch: "Fetch the sender's public keys", keys: "Public keys published by agent.example", valid: "Valid signature → agent.example's agent", sig: "signed with the private key" },
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';

function Step({ x, y, n }: { x: number; y: number; n: number }) {
	return (
		<g>
			<circle cx={x} cy={y} r="8" fill="var(--accent)" />
			<text x={x} y={y + 3.8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--background)">
				{n}
			</text>
		</g>
	);
}

export default function BotAuthDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const arrow = { stroke: "rgb(var(--gray))", strokeWidth: 1.5, markerEnd: "url(#bot-auth-arrow)" } as const;
	const box = { fill: "var(--background)", stroke: "rgb(var(--gray))", strokeOpacity: 0.45 } as const;
	return (
		<svg viewBox="0 0 360 330" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="bot-auth-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 행위자 */}
			<rect x="8" y="8" width="132" height="52" rx="8" {...box} />
			<text x="74" y="30" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--foreground)">
				{L.agent}
			</text>
			<text x="74" y="48" textAnchor="middle" fontSize="11" fontFamily={MONO} fill="var(--muted-foreground)">
				agent.example
			</text>
			<rect x="220" y="8" width="132" height="52" rx="8" {...box} />
			<text x="286" y="30" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--foreground)">
				{L.site}
			</text>
			<text x="286" y="48" textAnchor="middle" fontSize="11" fontFamily={MONO} fill="var(--muted-foreground)">
				air.example
			</text>

			{/* ① 서명한 요청 */}
			<line x1="142" y1="34" x2="216" y2="34" {...arrow} />
			<Step x={179} y={20} n={1} />
			<rect x="8" y="74" width="344" height="80" rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.6" />
			<text x="20" y="94" fontSize="11" fontWeight="600" fill="var(--accent)">
				{L.request}
			</text>
			<g fontSize="11.5" fontFamily={MONO} fill="var(--foreground)">
				<text x="20" y="114">
					GET /flights
				</text>
				<text x="20" y="132">
					<tspan fill="var(--accent)">Signature-Agent</tspan>: agent.example
				</text>
				<text x="20" y="150">
					<tspan fill="var(--accent)">Signature</tspan>: {L.sig}
				</text>
			</g>

			{/* ② 공개 키 목록 */}
			<line x1="286" y1="158" x2="286" y2="190" {...arrow} />
			<Step x={302} y={174} n={2} />
			<text x="270" y="178" textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
				{L.fetch}
			</text>
			<rect x="8" y="194" width="344" height="52" rx="8" {...box} />
			<text x="20" y="214" fontSize="11" fontWeight="600" fill="var(--foreground)">
				{L.keys}
			</text>
			<text x="20" y="234" fontSize="10.5" fontFamily={MONO} fill="var(--muted-foreground)">
				/.well-known/http-message-signatures-directory
			</text>

			{/* ③ 확인 */}
			<line x1="286" y1="250" x2="286" y2="276" {...arrow} />
			<Step x={302} y={263} n={3} />
			<rect x="8" y="280" width="344" height="42" rx="21" fill="var(--background)" stroke="var(--accent)" strokeOpacity="0.8" />
			<g stroke="var(--accent)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
				<path d="M 26 301 l 5 5 l 9 -10" />
			</g>
			<text x="50" y="305.5" fontSize="12.5" fontWeight="600" fill="var(--foreground)">
				{L.valid}
			</text>
		</svg>
	);
}

// 에이전트가 카드 번호 대신 사용자가 서명한 허락과 결제 토큰을 들고 결제하는 흐름을 보여주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "에이전트 결제의 흐름. 사용자는 '김포에서 제주 가는 항공권, 15만 원까지'라는 허락에 서명해 에이전트에게 건넨다. 에이전트는 이 허락과 결제 토큰을 들고 판매자 air.example에서 결제한다. 판매자는 결제가 허락한 범위 안인지 확인한 뒤 결제 회사에 토큰으로 결제를 요청한다. 실제 카드 번호는 결제 회사에만 있고, 에이전트와 판매자는 보지 못한다.",
	en: "How an agent pays. The user signs a permission, 'a Gimpo to Jeju flight, up to ₩150,000', and hands it to the agent. The agent pays at the merchant air.example with this permission and a payment token. The merchant checks the payment is within the permitted limit, then asks the payment provider to charge using the token. The real card number stays only with the payment provider; the agent and the merchant never see it.",
};
const T = {
	ko: { user: "사용자", signed: "사용자가 서명한 허락", route: "김포 → 제주 항공권", limit: "15만 원까지", seal: "서명", hands: "건넨다", agent: "에이전트", agentSub: "허락 + 결제 토큰", pays: "결제한다", merchant: "판매자", check: "허락한 범위 안인지 확인", charge: "토큰으로 결제 요청", provider: "결제 회사", only: "카드 번호는 여기에만", never: "에이전트와 판매자는 실제 카드 번호를 보지 못한다" },
	en: { user: "User", signed: "Signed permission", route: "Gimpo → Jeju flight", limit: "up to ₩150,000", seal: "Sign", hands: "hands over", agent: "Agent", agentSub: "permission + token", pays: "pays", merchant: "Merchant", check: "Checks the limit", charge: "Charges via token", provider: "Payment provider", only: "Card number only here", never: "The agent and merchant never see the real card number" },
} as const;

function Box({ x, y, w, h, title, sub }: { x: number; y: number; w: number; h: number; title: string; sub?: string }) {
	return (
		<g>
			<rect x={x} y={y} width={w} height={h} rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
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

export default function PaymentDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = T[lang];
	const arrow = { stroke: "rgb(var(--gray))", strokeWidth: 1.5, markerEnd: "url(#payment-arrow)" } as const;
	return (
		<svg viewBox="0 0 360 300" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="payment-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 사용자가 서명한 허락 */}
			<Box x={8} y={8} w={96} h={48} title={L.user} />
			<rect x="124" y="8" width="228" height="64" rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.7" />
			<text x="138" y="28" fontSize="11" fontWeight="600" fill="var(--accent)">
				{L.signed}
			</text>
			<text x="138" y="47" fontSize="12.5" fill="var(--foreground)">
				{L.route}
			</text>
			<text x="138" y="64" fontSize="12.5" fontWeight="700" fill="var(--foreground)">
				{L.limit}
			</text>
			<circle cx="322" cy="44" r="16" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
			<text x="322" y="48.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent)">
				{L.seal}
			</text>
			<line x1="106" y1="32" x2="120" y2="32" {...arrow} />

			{/* 에이전트 → 판매자 */}
			<line x1="150" y1="75" x2="98" y2="97" {...arrow} />
			<text x="132" y="96" fontSize="11" fill="var(--muted-foreground)">
				{L.hands}
			</text>
			<Box x={8} y={100} w={130} h={56} title={L.agent} sub={L.agentSub} />
			<line x1="140" y1="128" x2="216" y2="128" {...arrow} />
			<text x="178" y="120" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.pays}
			</text>
			<Box x={220} y={100} w={132} h={56} title={L.merchant} sub="air.example" />
			<text x="286" y="174" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{L.check}
			</text>

			{/* 판매자 → 결제 회사 */}
			<line x1="286" y1="182" x2="286" y2="210" {...arrow} />
			<text x="276" y="200" textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
				{L.charge}
			</text>
			<rect x="186" y="214" width="166" height="56" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<text x="269" y="236" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--foreground)">
				{L.provider}
			</text>
			<g transform={`translate(${lang === "en" ? 196 : 222} 247)`} stroke="var(--muted-foreground)" fill="none" strokeWidth="1.4">
				<rect x="0" y="4" width="11" height="9" rx="2" />
				<path d="M 2.5 4 V 1.8 a 3 3 0 0 1 6 0 V 4" />
			</g>
			<text x={lang === "en" ? 214 : 240} y="259" fontSize="11" fill="var(--muted-foreground)">
				{L.only}
			</text>
			<text x="8" y="292" fontSize="11.5" fill="var(--muted-foreground)">
				{L.never}
			</text>
		</svg>
	);
}

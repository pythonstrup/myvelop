// 1 ACU가 무엇을 묶은 단위인지, 4 ACU가 그것을 넷 쌓은 것임을 보여주는 정적 그림.
const LABELS = {
	ko: {
		aria: "1 ACU는 메모리 약 2GiB와 그에 맞는 CPU, 네트워크를 하나로 묶은 단위다. 이 묶음 넷을 쌓으면 4 ACU가 되고, 메모리 약 8GiB짜리 서버와 비슷하다.",
		memory: "메모리 약 2GiB",
		cpu: "그만큼의 CPU",
		network: "그만큼의 네트워크",
		countedBy: "메모리를 기준으로 센다",
		stack: "넷을 쌓으면",
		unit: "1 ACU · 메모리 약 2GiB",
		server: "메모리 약 8GiB짜리 서버와 비슷하다",
	},
	en: {
		aria: "1 ACU bundles about 2 GiB of memory with matching CPU and networking. Stacking four of these bundles makes 4 ACUs, similar to a server with about 8 GiB of memory.",
		memory: "Memory ~2 GiB",
		cpu: "Matching CPU",
		network: "Matching network",
		countedBy: "Counted by memory",
		stack: "Stack four",
		unit: "1 ACU · memory ~2 GiB",
		server: "Roughly an 8 GiB-memory server",
	},
} as const;

type Lang = keyof typeof LABELS;

export default function AcuUnitDiagram({ lang = "ko" }: { lang?: Lang }) {
	const t = LABELS[lang];
	const part = { fill: "var(--background)", stroke: "rgb(var(--gray))", strokeOpacity: 0.45 } as const;
	const unit = { fill: "var(--secondary)", stroke: "var(--accent)", strokeOpacity: 0.7 } as const;
	return (
		<svg viewBox="0 0 480 240" role="img" aria-label={t.aria} style={{ display: "block", maxWidth: 480, margin: "2rem auto" }}>
			<defs>
				<marker id="acu-unit-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			<text x="110" y="24" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--accent)">
				1 ACU
			</text>
			<rect x="30" y="38" width="160" height="152" rx="10" {...unit} />
			<rect x="42" y="50" width="136" height="58" rx="6" {...part} />
			<text x="110" y="84" textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--foreground)">
				{t.memory}
			</text>
			<rect x="42" y="116" width="136" height="30" rx="6" {...part} />
			<text x="110" y="136" textAnchor="middle" fontSize="13" fill="var(--foreground)">
				{t.cpu}
			</text>
			<rect x="42" y="152" width="136" height="30" rx="6" {...part} />
			<text x="110" y="172" textAnchor="middle" fontSize="13" fill="var(--foreground)">
				{t.network}
			</text>
			<text x="110" y="214" textAnchor="middle" fontSize="12.5" fill="var(--muted-foreground)">
				{t.countedBy}
			</text>

			<line x1="204" y1="114" x2="266" y2="114" stroke="rgb(var(--gray))" strokeWidth="1.5" markerEnd="url(#acu-unit-arrow)" />
			<text x="235" y="104" textAnchor="middle" fontSize="12.5" fill="var(--muted-foreground)">
				{t.stack}
			</text>

			<text x="370" y="24" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--accent)">
				4 ACU
			</text>
			{[0, 1, 2, 3].map((i) => (
				<g key={i}>
					<rect x="290" y={38 + i * 38.5} width="160" height="33" rx="6" {...unit} />
					<text x="370" y={59 + i * 38.5} textAnchor="middle" fontSize="12.5" fill="var(--foreground)">
						{t.unit}
					</text>
				</g>
			))}
			<text x="370" y="214" textAnchor="middle" fontSize="12.5" fill="var(--muted-foreground)">
				{t.server}
			</text>
		</svg>
	);
}

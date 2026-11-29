// CPUUtilization과 FreeableMemory가 지금 용량이 아니라 최대 ACU를 기준으로 계산되는 것을 보여주는 정적 그림.
const LABELS = {
	ko: {
		aria: "최대를 20 ACU로 정한 클러스터의 인스턴스가 지금 4 ACU에서 일하는 상황. 4 ACU 몫의 CPU를 다 써도 CPUUtilization은 최대 20 ACU의 CPU를 기준으로 계산되어 20%로 나온다. FreeableMemory도 최대 20 ACU, 약 40GiB를 기준으로 계산되어, 지금 쓰는 약 8GiB가 꽉 차도 아직 받지 않은 약 32GiB가 남은 메모리로 나온다.",
		cpuBasis: "지표가 쓰는 기준: 최대 20 ACU에서 쓸 수 있는 CPU",
		cpuNow: "지금 용량 4 ACU를 기준으로 보면",
		memBasis: "지표가 쓰는 기준: 최대 20 ACU, 메모리 약 40GiB",
		memUsed: "약 8GiB 사용",
		memRest: "아직 받지 않은 약 32GiB도 남은 메모리로 센다",
		memFooter: "지금 메모리가 꽉 차도 FreeableMemory는 약 32GiB로 나온다",
	},
	en: {
		aria: "An instance in a cluster with a maximum of 20 ACUs is working at 4 ACUs. Even when it uses all the CPU of its 4 ACUs, CPUUtilization is calculated against the CPU of the 20-ACU maximum and reads 20%. FreeableMemory is also calculated against the 20-ACU maximum, about 40 GiB, so even when the roughly 8 GiB in use is full, the roughly 32 GiB not yet allocated still counts as free memory.",
		cpuBasis: "Metric's baseline: the CPU available at the 20-ACU maximum",
		cpuNow: "Against the current 4 ACUs",
		memBasis: "Metric's baseline: the 20-ACU maximum, about 40 GiB of memory",
		memUsed: "~8 GiB used",
		memRest: "The ~32 GiB not yet allocated also counts as free",
		memFooter: "Even with memory full now, FreeableMemory reads about 32 GiB",
	},
} as const;

type Lang = keyof typeof LABELS;

// 20 ACU를 폭 440으로 그린다.
const X0 = 20;
const FULL = 440;
const PART = (FULL * 4) / 20;

export default function CpuBaselineDiagram({ lang = "ko" }: { lang?: Lang }) {
	const t = LABELS[lang];
	const track = { fill: "var(--secondary)", stroke: "rgb(var(--gray))", strokeOpacity: 0.5 } as const;
	const used = { fill: "var(--accent)", fillOpacity: 0.3, stroke: "var(--accent)" } as const;
	return (
		<svg viewBox="0 0 480 300" role="img" aria-label={t.aria} style={{ display: "block", maxWidth: 480, margin: "2rem auto" }}>
			<defs>
				<pattern id="cpu-baseline-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<line x1="0" y1="0" x2="0" y2="8" stroke="rgb(var(--gray))" strokeOpacity="0.45" strokeWidth="2" />
				</pattern>
			</defs>

			<text x={X0} y="22" fontSize="15" fontWeight="700" fill="var(--foreground)">
				CPUUtilization
			</text>
			<text x={X0} y="46" fontSize="12.5" fill="var(--muted-foreground)">
				{t.cpuBasis}
			</text>
			<rect x={X0} y="54" width={FULL} height="24" rx="4" {...track} />
			<rect x={X0} y="54" width={PART} height="24" rx="4" {...used} />
			<text x={X0 + PART + 10} y="71" fontSize="14" fontWeight="700" fill="var(--accent)">
				20%
			</text>
			<text x={X0} y="104" fontSize="12.5" fill="var(--muted-foreground)">
				{t.cpuNow}
			</text>
			<rect x={X0} y="112" width={PART} height="24" rx="4" {...used} />
			<text x={X0 + PART + 10} y="129" fontSize="14" fontWeight="700" fill="var(--accent)">
				100%
			</text>

			<text x={X0} y="180" fontSize="15" fontWeight="700" fill="var(--foreground)">
				FreeableMemory
			</text>
			<text x={X0} y="204" fontSize="12.5" fill="var(--muted-foreground)">
				{t.memBasis}
			</text>
			<rect x={X0} y="212" width={FULL} height="28" rx="4" {...track} />
			<rect x={X0 + PART} y="212" width={FULL - PART} height="28" rx="4" fill="url(#cpu-baseline-hatch)" />
			<rect x={X0} y="212" width={PART} height="28" rx="4" {...used} />
			<text x={X0 + PART / 2} y="231" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--accent)">
				{t.memUsed}
			</text>
			<text
				x={X0 + PART + (FULL - PART) / 2}
				y="231"
				textAnchor="middle"
				fontSize="12.5"
				fontWeight="600"
				fill="var(--foreground)"
				style={{ paintOrder: "stroke", stroke: "var(--secondary)", strokeWidth: 6, strokeLinejoin: "round" }}
			>
				{t.memRest}
			</text>
			<text x={X0} y="268" fontSize="12.5" fill="var(--muted-foreground)">
				{t.memFooter}
			</text>
		</svg>
	);
}

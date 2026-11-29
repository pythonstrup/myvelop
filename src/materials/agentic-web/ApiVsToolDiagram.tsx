// 기존 API는 개발자가 문서를 읽고 연동 코드를 짜야 쓸 수 있지만, 에이전트용 기능은 에이전트가 설명을 읽고 바로 부른다는 것을 견주는 정적 그림.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "왼쪽은 기존 API를 쓰는 과정이다. 개발자가 문서를 읽고, 연동 코드를 짜고, 코드를 배포해야 비로소 프로그램이 API를 부른다. 사이트마다 이 과정을 되풀이한다. 오른쪽은 에이전트용 기능을 쓰는 과정이다. 에이전트가 기능 설명을 읽고 그 자리에서 부른다. 처음 보는 사이트도 바로 쓸 수 있다.",
	en: "On the left is how an existing API gets used. A developer reads the docs, writes glue code, and deploys it before a program can call the API, and this repeats for every site. On the right is how a function for agents gets used. The agent reads the function's description and calls it on the spot, so it works even on a site it has never seen.",
};

type Col = { x: number; title: string; sub: string; steps: readonly string[]; note: string; hot: boolean };
const COLS: Record<Lang, readonly Col[]> = {
	ko: [
		{
			x: 8,
			title: "API",
			sub: "개발자가 읽는다",
			steps: ["문서를 읽는다", "연동 코드를 짠다", "코드를 배포한다", "프로그램이 부른다"],
			note: "사이트마다 처음부터 되풀이",
			hot: false,
		},
		{
			x: 184,
			title: "에이전트용 기능",
			sub: "에이전트가 읽는다",
			steps: ["기능 설명을 읽는다", "그 자리에서 부른다"],
			note: "처음 보는 사이트도 바로",
			hot: true,
		},
	],
	en: [
		{
			x: 8,
			title: "API",
			sub: "Developers read it",
			steps: ["Read the docs", "Write glue code", "Deploy the code", "Program calls it"],
			note: "Repeat for every site",
			hot: false,
		},
		{
			x: 184,
			title: "For agents",
			sub: "Agents read it",
			steps: ["Read the description", "Call it on the spot"],
			note: "Works on new sites too",
			hot: true,
		},
	],
};

const W = 168;
const BOX_H = 36;
const STEP = 52;
const FIRST = 54;

export default function ApiVsToolDiagram({ lang = "ko" }: { lang?: Lang }) {
	const height = FIRST + 4 * STEP - (STEP - BOX_H) + 36;
	return (
		<svg viewBox={`0 0 360 ${height}`} role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 440, margin: "2rem auto" }}>
			<defs>
				<marker id="api-vs-tool-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>
			{COLS[lang].map((col) => {
				const cx = col.x + W / 2;
				const ink = col.hot ? "var(--accent)" : "var(--foreground)";
				const last = FIRST + (col.steps.length - 1) * STEP + BOX_H;
				return (
					<g key={col.title}>
						<text x={cx} y="18" textAnchor="middle" fontSize="15" fontWeight="700" fill={ink}>
							{col.title}
						</text>
						<text x={cx} y="38" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">
							{col.sub}
						</text>
						{col.steps.map((s, i) => {
							const y = FIRST + i * STEP;
							return (
								<g key={s}>
									<rect
										x={col.x}
										y={y}
										width={W}
										height={BOX_H}
										rx="8"
										fill={col.hot ? "var(--secondary)" : "var(--background)"}
										stroke={col.hot ? "var(--accent)" : "rgb(var(--gray))"}
										strokeOpacity={col.hot ? 0.75 : 0.45}
									/>
									<text x={cx} y={y + 22.5} textAnchor="middle" fontSize="13" fill="var(--foreground)">
										{s}
									</text>
									{i < col.steps.length - 1 && (
										<line
											x1={cx}
											y1={y + BOX_H + 2}
											x2={cx}
											y2={y + STEP - 3}
											stroke="rgb(var(--gray))"
											strokeWidth="1.5"
											markerEnd="url(#api-vs-tool-arrow)"
										/>
									)}
								</g>
							);
						})}
						<text x={cx} y={last + 24} textAnchor="middle" fontSize="12.5" fontWeight="600" fill={col.hot ? "var(--accent)" : "var(--muted-foreground)"}>
							{col.note}
						</text>
					</g>
				);
			})}
		</svg>
	);
}

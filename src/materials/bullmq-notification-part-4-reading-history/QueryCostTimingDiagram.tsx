// 비교표의 "조회 비용의 모양" 행을 하루(0시~24시) 위에 펼친 그림.
// 세 레인에 같은 조회 시점을 찍고, 안마다 대가를 치르는 때를 바닥선 위의 막대로 그린다.
// 1. 서버리스 질의는 조회마다 큰 막대, 2. 분석 플랫폼은 하루 내내 깔린 띠와 조회마다 작은 막대,
// 3. Parquet 변환은 새벽 배치 한 번이다. 높이와 폭은 금액이 아니고 조회 횟수와 시각은 예시다.
// 정적 SVG — client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		title: "하루 중 언제 대가를 치르는가",
		queries: "조회",
		lanes: ["1. 서버리스 질의", "2. 분석 플랫폼", "3. Parquet 변환"],
		shapes: ["쿼리마다", "상시 + 쿼리마다", "변환할 때만"],
		notes: [
			"조회할 때마다 파일 나열, 왕복, 필요 없는 열의 파싱을 다시 낸다",
			"SQS·Lambda·플랫폼이 늘 떠 있어 아무도 묻지 않을 때도 적재는 돈다",
			"대가를 하루 한 번, 새벽 변환 배치로 몰아둔다",
		],
		batch: "변환 배치",
		hour: (h: number) => `${h}시`,
		caption: ["대가를 언제 치르는지만 그렸다. 높이는 금액이 아니다.", "조회 횟수와 시각은 예시다."],
		aria: "비교표의 조회 비용의 모양을 0시부터 24시까지 하루 위에 펼친 그림. 세 레인에 같은 조회 시점 여섯 개를 점선으로 찍었다. 1. 서버리스 질의는 조회할 때마다 파일 나열, 왕복, 필요 없는 열의 파싱을 다시 내므로 조회 시점마다 큰 막대가 선다. 2. 분석 플랫폼은 SQS·Lambda·플랫폼이 늘 떠 있어 하루 내내 이어지는 띠가 깔리고, 아무도 묻지 않을 때도 적재가 돌며, 조회 시점마다 작은 막대가 더해진다. 3. Parquet 변환은 대가를 새벽의 변환 배치 한 번으로 몰아두고, 조회 시점에는 큰 대가가 없다. 금액은 그리지 않았고 막대 높이도 금액이 아니며, 조회 횟수와 시각은 예시다.",
	},
	en: {
		title: "When each option pays over a day",
		queries: "queries",
		lanes: ["1. Serverless query", "2. Analysis platform", "3. Parquet conversion"],
		shapes: ["Per query", "Always-on + per query", "Only at conversion"],
		notes: [
			"every query pays again to list files, round-trip, and parse rows",
			"SQS, Lambda, and the platform stay up and load even when nobody asks",
			"the price is piled into one nightly conversion batch",
		],
		batch: "conversion batch",
		hour: (h: number) => `${String(h).padStart(2, "0")}:00`,
		caption: ["Only when each option pays is drawn. Heights are not amounts.", "The number and timing of queries are illustrative."],
		aria: "The shape of the query cost from the comparison table, laid over one day from 00:00 to 24:00. The same six query moments are marked with dotted lines in all three lanes. 1. Serverless query pays again on every query to list files, round-trip, and parse unneeded columns, so a tall bar rises at each query. 2. Analysis platform keeps SQS, Lambda, and the platform up, so a band runs the whole day, loading continues even when nobody asks, and a small bar is added at each query. 3. Parquet conversion piles the price into one conversion batch in the early morning, and nothing large is paid at query time. No amounts are drawn, bar heights are not amounts, and the number and timing of queries are illustrative.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 480;
const X0 = 22;
const X1 = 458;
const x = (h: number) => X0 + (h / 24) * (X1 - X0);

// 조회 시점과 새벽 배치는 예시 값이다.
const QUERIES = [9, 10.5, 13, 14.5, 16.5, 19];
const BATCH = { from: 1.5, to: 3 };
const HOURS = [0, 6, 12, 18, 24];

const Q_Y = 44;
const LANE_Y = 56;
const LANE_H = 84;
const TRACK_TOP = 26;
const TRACK_H = 26;
const AXIS_Y = LANE_Y + LANE_H * 3;
const H = AXIS_Y + 62;

const MARK_W = 12;
const BAND_H = 11;
const BUMP_H = 8;

export default function QueryCostTimingDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	const guide = {
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.55,
		strokeDasharray: "2 3",
	} as const;
	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "1.75rem auto" }}>
			<text x="8" y="20" fontSize="14.5" fontWeight="700" fill="var(--foreground)">
				{T.title}
			</text>

			{/* 세 레인이 함께 쓰는 조회 시점 */}
			<text x="12" y={Q_Y - 1} fontSize="11.5" fontWeight="600" fill="var(--muted-foreground)">
				{T.queries}
			</text>
			{QUERIES.map((q) => (
				<path key={q} d={`M ${x(q) - 5} ${Q_Y - 10} L ${x(q) + 5} ${Q_Y - 10} L ${x(q)} ${Q_Y - 2} z`} fill="rgb(var(--gray))" fillOpacity="0.75" />
			))}

			{T.lanes.map((name, i) => {
				const y = LANE_Y + i * LANE_H;
				const top = y + TRACK_TOP;
				const base = top + TRACK_H;
				return (
					<g key={name}>
						<rect x="4" y={y} width={W - 8} height={LANE_H - 8} rx="9" fill="var(--secondary)" fillOpacity="0.5" />
						<text x="12" y={y + 18} fontSize="12" fontWeight="700" fill="var(--foreground)">
							{name}
						</text>
						<text x={W - 12} y={y + 18} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
							{T.shapes[i]}
						</text>

						{QUERIES.map((q) => (
							<line key={q} x1={x(q)} y1={top - 4} x2={x(q)} y2={base} {...guide} />
						))}
						<line x1={X0} y1={base} x2={X1} y2={base} stroke="rgb(var(--gray))" strokeOpacity="0.5" />

						{/* 1. 조회할 때마다 처음부터 낸다. */}
						{i === 0
							? QUERIES.map((q) => <rect key={q} x={x(q) - MARK_W / 2} y={top} width={MARK_W} height={TRACK_H} rx="2" fill="var(--accent)" />)
							: null}

						{/* 2. 상시 인프라의 띠 위에 조회마다 작은 몫이 더해진다. */}
						{i === 1 ? (
							<g>
								<rect x={X0} y={base - BAND_H} width={X1 - X0} height={BAND_H} rx="2" fill="var(--accent)" fillOpacity="0.2" stroke="var(--accent)" strokeOpacity="0.45" />
								{QUERIES.map((q) => (
									<rect key={q} x={x(q) - MARK_W / 2} y={base - BAND_H - BUMP_H} width={MARK_W} height={BUMP_H} rx="1.5" fill="var(--accent)" />
								))}
							</g>
						) : null}

						{/* 3. 새벽 배치 한 번에 몰아 낸다. */}
						{i === 2 ? (
							<g>
								<rect x={x(BATCH.from)} y={top} width={x(BATCH.to) - x(BATCH.from)} height={TRACK_H} rx="2" fill="var(--accent)" />
								<text x={x(BATCH.to) + 6} y={top + TRACK_H / 2 + 4} fontSize="11" fontWeight="600" fill="var(--accent)">
									{T.batch}
								</text>
							</g>
						) : null}

						<text x="12" y={y + 68} fontSize="11" fill="var(--muted-foreground)">
							{T.notes[i]}
						</text>
					</g>
				);
			})}

			{/* 하루 축 */}
			<line x1={X0} y1={AXIS_Y} x2={X1} y2={AXIS_Y} stroke="rgb(var(--gray))" strokeOpacity="0.5" />
			{HOURS.map((h) => (
				<g key={h}>
					<line x1={x(h)} y1={AXIS_Y} x2={x(h)} y2={AXIS_Y + 4} stroke="rgb(var(--gray))" strokeOpacity="0.6" />
					<text x={x(h)} y={AXIS_Y + 16} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
						{T.hour(h)}
					</text>
				</g>
			))}

			<text x={W / 2} y={H - 26} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.caption[0]}
			</text>
			<text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.caption[1]}
			</text>
		</svg>
	);
}

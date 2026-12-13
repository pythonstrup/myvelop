// 설계 B의 job 트리에서 실패가 어디까지 올라가는지 보여 주는 그림.
// 2세대의 group.stage 하나가 재시도를 다 쓰고 실패하면 failParentOnFailure 때문에 2세대의 group.send도 실패하고,
// group.send에 걸린 ignoreDependencyOnFailure 때문에 리포트 job은 2세대를 기다림에서 빼고 나머지 세대가 끝나면 실행된다.
// 트리 모양은 PlanFlowDiagram과 같다. 정적 SVG라서 client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		reportSub: "1·3세대가 끝나면 실행된다",
		planSub: "세대를 나눈다",
		sendSubs: ["1세대 · 완료", "2세대 · 실패", "3세대 · 완료"],
		createSub: "세대당 하나 × 3",
		stageSubs: ["청크 × 10", "재시도 끝에 실패", "청크 × 5"],
		planUp: "실패하면 묶음 전체가 실패한다",
		sendUp: "실패하면 기다림에서 뺀다",
		createUp: "실패하면 계획 job도 실패한다",
		stageUp: "실패하면 발송도 실패한다",
		legend: ["실패한 job", "실패가 지나간 간선"],
		caption: "2세대 그룹은 트리거되지 않아 덜 담긴 채 나가지 않는다.",
		ignored: ["2세대의 실패는 ", "로 읽어 리포트에 적는다."],
		aria: "설계 B의 job 트리에서 실패가 어디까지 올라가는지 보여 주는 그림. 2세대의 group.stage 하나가 재시도를 다 쓰고 실패하면, group.stage에 걸린 failParentOnFailure 때문에 2세대의 group.send도 실패하고 2세대 그룹은 트리거되지 않아 덜 담긴 채 나가지 않는다. group.send에는 ignoreDependencyOnFailure가 걸려 있어 batch.report는 2세대를 기다림에서 빼고, 1세대와 3세대가 끝나면 실행된다. 2세대의 실패는 getIgnoredChildrenFailures()로 읽어 리포트에 적는다. group.create에서 batch.plan으로, batch.plan에서 batch.report로 가는 간선에는 failParentOnFailure가 걸려 있어 이쪽이 실패하면 묶음 전체가 실패한다. 이 장면에서 이 경로는 실패하지 않았다.",
	},
	en: {
		reportSub: "runs once gens 1 and 3 finish",
		planSub: "splits the batch",
		sendSubs: ["gen 1 · done", "gen 2 · failed", "gen 3 · done"],
		createSub: "one per gen × 3",
		stageSubs: ["chunks × 10", "out of retries", "chunks × 5"],
		planUp: "on failure, the batch fails",
		sendUp: "on failure, no longer awaited",
		createUp: "on failure, the plan fails",
		stageUp: "on failure, the send fails",
		legend: ["failed job", "failure path"],
		caption: "Gen 2's group is never triggered, so it never goes out underfilled.",
		ignored: ["The report reads gen 2's failure via ", "."],
		aria: "Where a failure travels in Design B's job tree. When one group.stage job in generation 2 fails after using up its retries, failParentOnFailure on group.stage fails generation 2's group.send too, so the generation 2 group is never triggered and never goes out underfilled. group.send carries ignoreDependencyOnFailure, so batch.report drops generation 2 from what it waits on and runs once generations 1 and 3 finish. Generation 2's failure is read with getIgnoredChildrenFailures() and written into the report. The edges from group.create to batch.plan and from batch.plan to batch.report carry failParentOnFailure, so a failure there fails the whole batch; in this scene that path does not fail.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 470;
const COL_W = 108;
const GAP = 6;
const X0 = 10;
const colX = (i: number) => X0 + i * (COL_W + GAP);
const colC = (i: number) => colX(i) + COL_W / 2;

const REPORT = { x: 135, y: 14, w: 200, h: 48 };
const ROW2 = { y: 166, h: 48 };
const ROW3 = { y: 282, h: 44 };
const H = 412;
// 실패한 세대의 열. 0열은 batch.plan과 group.create, 1~3열이 1~3세대다.
const FAILED = 2;

type Variant = "box" | "writer" | "failed";

export default function FailurePropagationDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	const mono = 'ui-monospace, "SF Mono", Menlo, monospace';
	const halo = {
		paintOrder: "stroke",
		stroke: "var(--background, #fff)",
		strokeWidth: 7,
		strokeLinejoin: "round",
	} as const;
	const edge = {
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.7,
		strokeWidth: 1.4,
		markerEnd: "url(#fpd-arrow)",
	} as const;
	const failEdge = {
		stroke: "var(--destructive)",
		strokeWidth: 1.8,
		strokeDasharray: "5 4",
		markerEnd: "url(#fpd-arrow-fail)",
	} as const;
	const option = { fontSize: 11, fontWeight: 600, fontFamily: mono, fill: "var(--accent)", ...halo } as const;
	const effect = { fontSize: 11, fill: "var(--muted-foreground)", ...halo } as const;
	const reportC = REPORT.x + REPORT.w / 2;

	const frame = (x: number, y: number, w: number, h: number, variant: Variant) => {
		if (variant === "failed") {
			return (
				<g>
					<rect x={x} y={y} width={w} height={h} rx="8" fill="var(--secondary)" />
					<rect x={x} y={y} width={w} height={h} rx="8" fill="var(--destructive)" fillOpacity="0.12" stroke="var(--destructive)" strokeWidth="1.6" />
				</g>
			);
		}
		const stroke = variant === "writer" ? "var(--accent)" : "rgb(var(--gray))";
		const strokeOpacity = variant === "writer" ? 0.75 : 0.45;
		return <rect x={x} y={y} width={w} height={h} rx="8" fill="var(--secondary)" stroke={stroke} strokeOpacity={strokeOpacity} />;
	};

	const node = (x: number, y: number, w: number, h: number, title: string, sub: string, variant: Variant, titleSize = 13) => (
		<g>
			{frame(x, y, w, h, variant)}
			<text x={x + w / 2} y={y + h / 2 - 3} textAnchor="middle" fontSize={titleSize} fontWeight="700" fontFamily={mono} fill="var(--foreground)">
				{title}
			</text>
			<text
				x={x + w / 2}
				y={y + h / 2 + 13}
				textAnchor="middle"
				fontSize="11"
				fontWeight={variant === "failed" ? 600 : 400}
				fill={variant === "failed" ? "var(--destructive)" : "var(--muted-foreground)"}
			>
				{sub}
			</text>
		</g>
	);

	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "2rem auto" }}>
			<defs>
				<marker id="fpd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
				<marker id="fpd-arrow-fail" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="var(--destructive)" />
				</marker>
			</defs>

			{/* 2행 → 리포트. 계획 job은 failParentOnFailure, 세대별 발송 job은 ignoreDependencyOnFailure로 붙어 있다. */}
			{[0, 1, 2, 3].map((i) => (
				<line key={i} x1={colC(i)} y1={ROW2.y} x2={reportC + (i - 1.5) * 34} y2={REPORT.y + REPORT.h + 2} {...(i === FAILED ? failEdge : edge)} />
			))}

			{/* 3행 → 2행. 그룹 생성과 청크 담기는 모두 failParentOnFailure로 붙어 있다. */}
			{[0, 1, 2, 3].map((i) => (
				<line key={i} x1={colC(i)} y1={ROW3.y - 4} x2={colC(i)} y2={ROW2.y + ROW2.h + 2} {...(i === FAILED ? failEdge : edge)} />
			))}

			{/* 간선 라벨: 걸린 옵션과, 그 자리에서 실패하면 일어나는 일 */}
			<text x={X0} y="74" {...option}>
				failParentOnFailure
			</text>
			<text x={X0} y="89" {...effect}>
				{T.planUp}
			</text>
			<text x="277" y="130" textAnchor="middle" {...option}>
				ignoreDependencyOnFailure
			</text>
			<text x="282" y="145" textAnchor="middle" {...effect}>
				{T.sendUp}
			</text>
			<text x={X0} y="242" {...option}>
				failParentOnFailure
			</text>
			<text x={X0} y="257" {...effect}>
				{T.createUp}
			</text>
			<text x={colC(FAILED)} y="242" textAnchor="middle" {...option}>
				failParentOnFailure
			</text>
			<text x={colC(FAILED)} y="257" textAnchor="middle" {...effect}>
				{T.stageUp}
			</text>

			{node(REPORT.x, REPORT.y, REPORT.w, REPORT.h, "batch.report", T.reportSub, "writer")}
			{node(colX(0), ROW2.y, COL_W, ROW2.h, "batch.plan", T.planSub, "writer")}
			{[1, 2, 3].map((i) => (
				<g key={i}>{node(colX(i), ROW2.y, COL_W, ROW2.h, "group.send", T.sendSubs[i - 1], i === FAILED ? "failed" : "box")}</g>
			))}

			{/* 3행: 여러 개를 겹친 카드로 보여 주고, 실패한 세대는 맨 앞 카드 하나만 실패로 칠한다. */}
			{[0, 1, 2, 3].map((i) => (
				<g key={i}>
					{frame(colX(i) + 6, ROW3.y + 6, COL_W - 6, ROW3.h, "box")}
					{frame(colX(i) + 3, ROW3.y + 3, COL_W - 6, ROW3.h, "box")}
					{node(
						colX(i),
						ROW3.y,
						COL_W - 6,
						ROW3.h,
						i === 0 ? "group.create" : "group.stage",
						i === 0 ? T.createSub : T.stageSubs[i - 1],
						i === FAILED ? "failed" : "box",
						12,
					)}
				</g>
			))}

			{/* 범례 */}
			<rect x="125" y="349" width="16" height="11" rx="3" fill="var(--secondary)" />
			<rect x="125" y="349" width="16" height="11" rx="3" fill="var(--destructive)" fillOpacity="0.12" stroke="var(--destructive)" strokeWidth="1.4" />
			<text x="147" y="358" fontSize="11" fill="var(--muted-foreground)">
				{T.legend[0]}
			</text>
			<line x1="233" y1="354.5" x2="257" y2="354.5" stroke="var(--destructive)" strokeWidth="1.8" strokeDasharray="5 4" />
			<text x="263" y="358" fontSize="11" fill="var(--muted-foreground)">
				{T.legend[1]}
			</text>

			<text x={W / 2} y={H - 28} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.caption}
			</text>
			<text x={W / 2} y={H - 11} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.ignored[0]}
				<tspan fontFamily={mono}>getIgnoredChildrenFailures()</tspan>
				{T.ignored[1]}
			</text>
		</svg>
	);
}

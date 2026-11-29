// 브라우저 에이전트가 같은 검색 폼을 보는 두 방식: 스크린샷을 보고 좌표로 누르기, 접근성 트리를 읽고 번호로 누르기.
type Lang = "ko" | "en";
const ARIA: Record<Lang, string> = {
	ko: "같은 검색 폼을 에이전트가 보는 두 방식. 위는 화면을 찍어서 보는 방식으로, 모델은 이미지를 보고 검색 버튼의 좌표를 골라 left_click [184, 132]처럼 답한다. 아래는 페이지 구조를 읽어서 보는 방식으로, 모델은 textbox 출발, textbox 도착, textbox 날짜, button 검색처럼 요소의 종류와 이름이 적힌 글을 읽고, 검색 버튼에 붙은 번호 e6을 골라 click e6처럼 답한다.",
	en: "Two ways an agent sees the same search form. Top: it captures the screen, and the model looks at the image, picks the coordinates of the Search button, and answers like left_click [184, 132]. Bottom: it reads the page structure, and the model reads text listing each element's role and name, such as textbox From, textbox To, textbox Date, and button Search, then picks the number e6 attached to the Search button and answers like click e6.",
};
const LABELS = {
	ko: { shotTitle: "화면을 찍어서 본다", shotSub: "모델이 받는 것: 이미지", treeTitle: "구조를 읽어서 본다", treeSub: "모델이 받는 것: 글 (접근성 트리)", answer: "모델의 답", fields: ["출발", "도착", "날짜"], search: "검색" },
	en: { shotTitle: "Look at a screenshot", shotSub: "The model gets: an image", treeTitle: "Read the page structure", treeSub: "The model gets: text (accessibility tree)", answer: "Model's answer", fields: ["From", "To", "Date"], search: "Search" },
} as const;

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
const treeOf = (lang: Lang) => {
	const [a, b, c] = LABELS[lang].fields;
	return [
		{ line: `- textbox "${a}" [ref=e3]`, hot: false },
		{ line: `- textbox "${b}" [ref=e4]`, hot: false },
		{ line: `- textbox "${c}" [ref=e5]`, hot: false },
		{ line: `- button "${LABELS[lang].search}" [ref=e6]`, hot: true },
	];
};

function Answer({ y, verb, arg, label }: { y: number; verb: string; arg: string; label: string }) {
	return (
		<g>
			<text x="300" y={y - 34} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{label}
			</text>
			<rect x="252" y={y - 24} width="96" height="48" rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.75" />
			<text x="300" y={y - 4} textAnchor="middle" fontSize="12.5" fontFamily={MONO} fill="var(--accent)">
				{verb}
			</text>
			<text x="300" y={y + 14} textAnchor="middle" fontSize="12.5" fontFamily={MONO} fill="var(--foreground)">
				{arg}
			</text>
		</g>
	);
}

function Arrow({ y }: { y: number }) {
	return <line x1="232" y1={y} x2="246" y2={y} stroke="rgb(var(--gray))" strokeWidth="1.5" markerEnd="url(#two-ways-arrow)" />;
}

export default function TwoWaysDiagram({ lang = "ko" }: { lang?: Lang }) {
	const L = LABELS[lang];
	const TREE = treeOf(lang);
	const field = { fill: "var(--background)", stroke: "rgb(var(--gray))", strokeOpacity: 0.5 } as const;
	const A = 0;
	const B = 196;
	return (
		<svg viewBox="0 0 360 372" role="img" aria-label={ARIA[lang]} style={{ display: "block", maxWidth: 460, margin: "2rem auto" }}>
			<defs>
				<marker id="two-ways-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
				<pattern id="two-ways-pixels" width="6" height="6" patternUnits="userSpaceOnUse">
					<circle cx="1" cy="1" r="0.6" fill="rgb(var(--gray))" fillOpacity="0.35" />
				</pattern>
			</defs>

			{/* ① 화면을 찍어서 본다 */}
			<text x="8" y={A + 16} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.shotTitle}
			</text>
			<text x="8" y={A + 36} fontSize="12" fill="var(--muted-foreground)">
				{L.shotSub}
			</text>
			<rect x="8" y={A + 48} width="216" height="128" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			<rect x="8" y={A + 48} width="216" height="128" rx="8" fill="url(#two-ways-pixels)" />
			{L.fields.map((label, i) => (
				<g key={label}>
					<text x="20" y={A + 72 + i * 24} fontSize="10.5" fill="var(--muted-foreground)">
						{label}
					</text>
					<rect x="52" y={A + 61 + i * 24} width="160" height="16" rx="4" {...field} />
				</g>
			))}
			<rect x="148" y={A + 134} width="64" height="20" rx="5" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.6" />
			<text x="180" y={A + 148} textAnchor="middle" fontSize="10.5" fill="var(--accent)">
				{L.search}
			</text>
			<g stroke="var(--accent)" strokeWidth="1.5" fill="none">
				<circle cx="180" cy={A + 144} r="16" />
				<line x1="180" y1={A + 124} x2="180" y2={A + 131} />
				<line x1="180" y1={A + 157} x2="180" y2={A + 164} />
				<line x1="160" y1={A + 144} x2="167" y2={A + 144} />
				<line x1="193" y1={A + 144} x2="200" y2={A + 144} />
			</g>
			<text x="156" y={A + 148} textAnchor="end" fontSize="10.5" fontFamily={MONO} fill="var(--accent)">
				(184, 132)
			</text>
			<Arrow y={A + 112} />
			<Answer y={A + 112} verb="left_click" arg="[184, 132]" label={L.answer} />

			{/* ② 구조를 읽어서 본다 */}
			<text x="8" y={B + 16} fontSize="14" fontWeight="700" fill="var(--foreground)">
				{L.treeTitle}
			</text>
			<text x="8" y={B + 36} fontSize="12" fill="var(--muted-foreground)">
				{L.treeSub}
			</text>
			<rect x="8" y={B + 48} width="216" height="128" rx="8" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.45" />
			{TREE.map((row, i) => (
				<g key={row.line}>
					{row.hot && <rect x="14" y={B + 134} width="204" height="22" rx="4" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.6" />}
					<text x="20" y={B + 78 + i * 24} fontSize="11.5" fontFamily={MONO} fill={row.hot ? "var(--accent)" : "var(--foreground)"}>
						{row.line}
					</text>
				</g>
			))}
			<Arrow y={B + 112} />
			<Answer y={B + 112} verb="click" arg="e6" label={L.answer} />
		</svg>
	);
}

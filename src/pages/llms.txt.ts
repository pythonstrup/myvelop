import type { APIRoute } from 'astro';
import type { CollectionEntry } from 'astro:content';
import { SITE_DESCRIPTION, SITE_DESCRIPTION_KO, SITE_TITLE } from '../consts';
import { homeCopy, type Lang } from '../data/home';
import { postHref } from '../lib/blog';
import { getHomeSections } from '../lib/home';
import { getNotesByDate, noteDescription, noteHref, notesBase, notesFeedInfo, noteTitle } from '../lib/notes';

// 각 언어를 홈과 같은 순서로 묶는다. 시작 글, 주제별 연재(읽는 순서), 그 밖의 글(최신순), 노트다.
// 노트 색인은 일부 노트만 키워드로 가리키므로, 색인 링크 뒤에 노트 전부를 최신순으로 싣는다.
// llmstxt.org 규격은 H2 섹션만 목록의 단위로 보므로 언어도 섹션 제목에 붙인다.
const languageLabel: Record<Lang, string> = { en: 'English', ko: '한국어' };
const otherPostsTitle: Record<Lang, string> = { en: 'Other posts', ko: '그 밖의 글' };
const otherPostsLead: Record<Lang, string> = {
	en: 'Posts outside the lists above, newest first.',
	ko: '위 목록에 없는 글을 최신순으로 모았습니다.',
};

export const GET: APIRoute = async ({ site }) => {
	const origin = site ?? new URL('https://pythonstrup.com');
	const absolute = (path: string) => new URL(path, origin).href;
	const postLine = (post: CollectionEntry<'blog'>) =>
		`- [${post.data.title}](${absolute(postHref(post))}): ${post.data.description}`;

	const lines = [
		`# ${SITE_TITLE}`,
		'',
		'> Bilingual blog on backend engineering, databases, and LLM infrastructure. English pages live at /, Korean pages under /ko/.',
		'',
		SITE_DESCRIPTION,
		SITE_DESCRIPTION_KO,
		'',
		'Each language starts with a hand-picked list for a first visit, then series in reading order, then the remaining posts newest first, then short notes.',
		'',
	];

	function section(title: string, lead: string, items: string[]) {
		lines.push(`## ${title}`, '', lead, '', ...items, '');
	}

	for (const lang of ['en', 'ko'] as const) {
		const { posts, startHere, topics } = await getHomeSections(lang);
		const label = languageLabel[lang];
		const base = lang === 'ko' ? '/ko' : '';
		const listed = new Set([...startHere, ...topics.flatMap((entry) => entry.posts)]);

		section(`${homeCopy[lang].startTitle} (${label})`, homeCopy[lang].startLead, startHere.map(postLine));

		for (const { topic, posts: seriesPosts } of topics) {
			const guide =
				topic.href && topic.hrefLabel ? [`- [${topic.hrefLabel[lang]}](${absolute(`${base}${topic.href}`)})`] : [];
			section(`${topic.title[lang]} (${label})`, topic.summary[lang], [...guide, ...seriesPosts.map(postLine)]);
		}

		section(
			`${otherPostsTitle[lang]} (${label})`,
			otherPostsLead[lang],
			posts.filter((post) => !listed.has(post)).map(postLine),
		);

		const noteLines = (await getNotesByDate(lang)).map(({ note }) => {
			const description = noteDescription(note);
			const link = `- [${noteTitle(note)}](${absolute(noteHref(note))})`;
			return description ? `${link}: ${description}` : link;
		});
		section(`${homeCopy[lang].notes} (${label})`, notesFeedInfo(lang).description, [
			`- [${homeCopy[lang].notesIndex}](${absolute(`${notesBase(lang)}/`)})`,
			...noteLines,
		]);
	}

	return new Response(lines.join('\n'), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
};

import {
	HOME_RECENT_NOTES,
	HOME_RECENT_POSTS,
	homeCopy,
	startHereSlugs,
	topicHubs,
	type Lang,
} from '../data/home';
import { getBlogPosts, postHref, postSlug, sortSeries } from './blog';
import { getNotesByDate, noteHref, notesFeedInfo, noteTitle } from './notes';

export interface HomePost {
	title: string;
	href: string;
	date: Date;
}

/** 시작 글과 주제별 연재 글을 실제 글로 바꾼다. 홈과 /llms.txt가 같은 묶음을 쓴다. */
export async function getHomeSections(lang: Lang) {
	const posts = await getBlogPosts(lang);
	const bySlug = new Map(posts.map((post) => [postSlug(post), post]));

	const startHere = startHereSlugs.map((slug) => {
		const post = bySlug.get(slug);
		if (!post) throw new Error(`Homepage references a missing ${lang} post: ${slug}`);
		return post;
	});

	const topics = topicHubs.map((topic) => {
		const seriesName = topic.series[lang];
		const seriesPosts = sortSeries(posts.filter((post) => post.data.series === seriesName));
		if (seriesPosts.length === 0) {
			throw new Error(`Homepage topic "${topic.title.en}" has no ${lang} posts in series "${seriesName}"`);
		}
		return { topic, posts: seriesPosts };
	});

	return { posts, startHere, topics };
}

export async function getHomePage(lang: Lang) {
	const { posts, startHere, topics: topicSections } = await getHomeSections(lang);
	const copy = homeCopy[lang];
	const base = lang === 'ko' ? '/ko' : '';

	// 주제는 연재 글을 다시 나열하지 않는다. 시작 글·최근 글과 같은 제목이 겹치기 때문이다.
	const topics = topicSections.map(({ topic, posts: seriesPosts }) => {
		const entry =
			topic.href && topic.hrefLabel
				? { href: `${base}${topic.href}`, label: topic.hrefLabel[lang] }
				: { href: postHref(seriesPosts[0]), label: copy.startSeries };
		return {
			title: topic.title[lang],
			summary: topic.summary[lang],
			countLabel: lang === 'ko' ? `${seriesPosts.length}편` : `${seriesPosts.length} posts`,
			entry,
		};
	});

	const notes = (await getNotesByDate(lang)).slice(0, HOME_RECENT_NOTES).map(({ note, published }) => ({
		title: noteTitle(note),
		href: noteHref(note),
		date: published,
	}));

	return {
		copy,
		lang,
		blogHref: `${base}/blog/`,
		notesHref: `${base}/notes/`,
		aboutHref: `${base}/about/`,
		notesFeedHref: notesFeedInfo(lang).href,
		startHere: startHere.map(
			(post): HomePost => ({ title: post.data.title, href: postHref(post), date: post.data.pubDate }),
		),
		topics,
		recentPosts: posts.slice(0, HOME_RECENT_POSTS).map((post) => ({
			title: post.data.title,
			href: postHref(post),
			date: post.data.pubDate,
		})),
		notes,
	};
}

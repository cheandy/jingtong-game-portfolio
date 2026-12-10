'use strict';

// The portfolio runs the game and its demo forum in the visitor's browser.
async function browserForum(resource, payload) {
  const [path, query] = resource.split('?');
  const params = new URLSearchParams(query);
  const snapshot = post => ({
    ...structuredClone(post),
    localId: post.id,
    commentCount: post.comments?.length ?? 0,
  });

  if (!path) return { posts: state.forum.map(snapshot) };
  if (path === '/xp') return { today: 0, total: 0 };

  if (path === '/publish') {
    const previous = state.forum.find(post => post.id === payload.id);
    return { post: {
      ...payload,
      author: state.player14.name,
      authorId: state.player14.id,
      at: previous?.at ?? Date.now(),
      likes: previous?.likes ?? 0,
      liked: previous?.liked ?? false,
      likedAt14: previous?.likedAt14,
    } };
  }

  const post = state.forum.find(entry => entry.id === (params.get('work') ?? payload?.work));
  if (!post) throw new Error('找不到这条作品');
  if (path === '/detail') return { post: snapshot(post) };
  if (path === '/thread') return snapshot(post);

  if (path === '/like') {
    if (Boolean(post.liked) !== payload.liked) {
      post.likes = Math.max(0, (post.likes || 0) + (payload.liked ? 1 : -1));
      post.liked = payload.liked;
      post.likedAt14 = payload.liked ? Date.now() : null;
      save();
    }
    return snapshot(post);
  }

  if (path === '/comment') {
    post.comments ??= [];
    if (!post.comments.some(comment => comment.id === payload.requestId)) {
      post.comments.push({
        id: payload.requestId,
        author: state.player14.name,
        authorId: state.player14.id,
        text: payload.text,
        replyTo: payload.replyTo,
      });
      save();
    }
    return snapshot(post);
  }

  throw new Error('此功能仅在账号服务版提供');
}

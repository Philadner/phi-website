 import { useCallback, useEffect, useMemo, useState } from "react";

type NewsArticle = {
  id?: string;
  title: string;
  content: string;
  author?: string;
  createdAt: string;
};

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function News() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    if (submitting) return false;
    if (!title.trim() || !content.trim()) return false;
    if (title.trim().length > 120) return false;
    if (content.trim().length > 10_000) return false;
    if (author.trim().length > 60) return false;
    return true;
  }, [author, content, submitting, title]);

  const apiUrl = useMemo(() => {
    if (document.documentElement.dataset.themeDemo === 'true') return '/api/theme-demo-news';
    return (
      (import.meta.env.VITE_NEWS_API_URL as string | undefined) ??
      "https://api.phi.me.uk/kv/news"
    );
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(apiUrl, { method: "GET" });
      const json = (await r.json()) as unknown;

      if (!r.ok) {
        const msg =
          typeof json === "object" && json !== null && "error" in json
            ? String((json as { error?: unknown }).error ?? "Failed to load news")
            : "Failed to load news";
        setError(msg);
        setArticles([]);
        return;
      }

      const list = Array.isArray(json) ? (json as NewsArticle[]) : [];
      setArticles(list);
    } catch (e: unknown) {
      setError(String(e));
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMsg(null);
    setError(null);
    setSubmitting(true);

    try {
      const r = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          author: author.trim() ? author.trim() : undefined,
        }),
      });

      const json = (await r.json()) as unknown;
      if (!r.ok) {
        const msg =
          typeof json === "object" && json !== null && "error" in json
            ? String((json as { error?: unknown }).error ?? "Failed to post")
            : "Failed to post";
        setSubmitMsg(msg);
        return;
      }

      setTitle("");
      setContent("");
      setAuthor("");
      setSubmitMsg("Posted.");
      await load();
    } catch (err: unknown) {
      setSubmitMsg(String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-site" className="labs-page news">
      <div className="news-heading">
        <h1 className="CenterTitle">News</h1>
        <button type="button" onClick={() => setShowAdd(v => !v)}
          aria-expanded={showAdd}
        >
          {showAdd ? "Close" : "Add article"}
        </button>
      </div>

      <div className="SpaceDiv" />

      {showAdd ? (
        <form
          onSubmit={onSubmit}
          style={{
            maxWidth: 900,
            width: "100%",
            margin: 0,
            padding: 16,
            border: "1px solid var(--news-border, gold)",
            borderRadius: 16,
          }}
        >
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              style={{
                flex: "1 1 280px",
                padding: 10,
                borderRadius: 12,
                border: "1px solid var(--news-border, rgba(255,215,0,0.6))",
                background: "var(--news-input-background, rgba(0,0,0,0.5))",
                color: "var(--news-text, gold)",
                outlineColor: "var(--pop)",
              }}
            />
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author (optional)"
              style={{
                flex: "1 1 200px",
                padding: 10,
                borderRadius: 12,
                border: "1px solid var(--news-border, rgba(255,215,0,0.6))",
                background: "var(--news-input-background, rgba(0,0,0,0.5))",
                color: "var(--news-text, gold)",
                outlineColor: "var(--pop)",
              }}
            />
          </div>

          <div style={{ height: 10 }} />

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your news..."
            rows={6}
            style={{
              width: "100%",
              padding: 10,
              borderRadius: 12,
              border: "1px solid var(--news-border, rgba(255,215,0,0.6))",
              background: "var(--news-input-background, rgba(0,0,0,0.5))",
              color: "var(--news-text, gold)",
              outlineColor: "var(--pop)",
              resize: "vertical",
              boxSizing: "border-box",
            }}
          />

          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
            <button
              type="submit"
              disabled={!canSubmit}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid var(--news-border, gold)",
                background: canSubmit ? "var(--news-action-background, gold)" : "var(--news-input-background, rgba(255,215,0,0.2))",
                color: canSubmit ? "var(--news-action-text, black)" : "var(--news-text, rgba(255,215,0,0.8))",
                cursor: canSubmit ? "pointer" : "not-allowed",
                fontWeight: 800,
              }}
            >
              {submitting ? "Posting..." : "Post"}
            </button>

            {submitMsg ? <span style={{ color: "var(--news-text, gold)" }}>{submitMsg}</span> : null}
          </div>
        </form>
      ) : null}

      <div className="SpaceDiv" />

      {error ? (
        <p className="BodyTextLeft" style={{ color: "var(--news-text, gold)" }}>
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="BodyTextLeft" style={{ color: "var(--news-text, gold)" }}>
          Loading...
        </p>
      ) : null}

      {!loading && !error && !articles.length && <p>No news yet. You can write the first article.</p>}
      {!loading &&
        articles
          .slice()
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
          .map((a, i) => (
            <article key={a.id ?? `${a.createdAt}-${i}`}>
              <h2 className="HeadingLeft">{a.title}</h2>
              <p className="BodyTextLeft">
                {formatDate(a.createdAt)}
                {a.author ? ` — ${a.author}` : ""}
              </p>
              <div className="SpaceDiv" />
              {a.content.split("\n").map((line, idx) =>
                line.trim() ? (
                  <p key={idx} className="BodyTextLeft">
                    {line}
                  </p>
                ) : (
                  <div key={idx} className="SpaceDiv" />
                )
              )}
              <div className="SpaceDiv" />
            </article>
          ))}
    </main>
  );
}

export default News;

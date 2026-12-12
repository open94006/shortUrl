import { useState, type SubmitEvent } from 'react';

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:5100';

// 成功回短網址全文；失敗丟出 server 給的錯誤訊息
async function createShortUrl(url: string): Promise<string> {
    const res = await fetch(`${SERVER_URL}/api/shortUrl`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });
    const json: { new_url?: string; error?: string } = await res.json();
    if (!res.ok || !json.new_url) throw new Error(json.error ?? '傳送網址失敗');
    return `${SERVER_URL}/${json.new_url}`;
}

async function copyText(text: string) {
    try {
        await navigator.clipboard.writeText(text);
        alert('複製成功');
    } catch (err) {
        console.error('複製失敗：', err);
        alert('複製失敗');
    }
}

function App() {
    const [url, setUrl] = useState('');
    const [shortUrl, setShortUrl] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        try {
            setShortUrl(await createShortUrl(url));
        } catch (err) {
            alert(err instanceof Error ? err.message : '傳送網址失敗');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div>
            <h1>短網址服務</h1>
            <form onSubmit={handleSubmit}>
                <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} />
                <button type="submit" disabled={loading}>
                    {loading ? '送出中…' : '送出'}
                </button>
            </form>
            {shortUrl && (
                <>
                    <h2>輸出結果：{shortUrl}</h2>
                    <button type="button" onClick={() => copyText(shortUrl)}>
                        複製
                    </button>
                </>
            )}
        </div>
    );
}

export default App;

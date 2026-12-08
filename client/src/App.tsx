import { useState } from 'react';

interface ShortUrlResponse {
    new_url: string;
}

function UrlInput({ onChange }: { onChange: ({ url_string }: { url_string: string }) => void }) {
    return (
        <input
            type="text"
            onChange={(e) => {
                const value = e.target.value;
                onChange({ url_string: value });
            }}
        />
    );
}

async function shortUrl({ url, setEvent }: { url: string; setEvent: (url: string) => void }) {
    try {
        const response = await fetch('http://localhost:5100/api/shortUrl', {
            method: 'post',
            body: JSON.stringify({ url }),
            headers: {
                'Content-Type': 'application/json',
            },
        });

        const json: ShortUrlResponse = await response.json();
        setEvent(json.new_url);
    } catch (error) {
        alert('傳送網址失敗');
    }
}

function App() {
    const [url, setUrl] = useState('');
    const [newUrl, setNewUrl] = useState('');

    return (
        <div>
            <h1>短網址服務</h1>
            <UrlInput
                onChange={({ url_string }: { url_string: string }) => {
                    setUrl(url_string);
                }}
            />
            <button
                type="button"
                onClick={() =>
                    shortUrl({
                        url,
                        setEvent: (url) => {
                            setNewUrl(url);
                        },
                    })
                }
            >
                送出
            </button>
            <h2>輸出結果：{newUrl}</h2>
        </div>
    );
}

export default App;

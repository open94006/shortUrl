import { useState, type SubmitEvent } from 'react';
import { Copy } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { AppSidebar } from '@/components/app-sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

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
        toast.success('複製成功');
    } catch (err) {
        console.error('複製失敗：', err);
        toast.error('複製失敗');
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
            toast.error(err instanceof Error ? err.message : '傳送網址失敗');
        } finally {
            setLoading(false);
        }
    }

    return (
        <SidebarProvider defaultOpen={!document.cookie.includes('sidebar_state=false')}>
            <AppSidebar />
            <SidebarInset>
                <header className="flex h-16 items-center p-4">
                    <SidebarTrigger variant="outline" className="max-md:scale-125" />
                </header>
                <div className="w-full max-w-3xl space-y-6 px-4 py-6">
                    <h1 className="text-2xl font-bold tracking-tight">短網址服務</h1>
                    <Card>
                        <CardHeader>
                            <CardTitle>建立短網址</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-2">
                                <Label htmlFor="url">網址</Label>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <Input id="url" type="url" required placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
                                    <Button type="submit" disabled={loading}>
                                        {loading ? '送出中…' : '送出'}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                    {shortUrl && (
                        <Card>
                            <CardHeader>
                                <CardTitle>輸出結果</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <code className="flex-1 rounded-md bg-muted px-3 py-2 text-sm break-all">{shortUrl}</code>
                                <Button type="button" variant="outline" onClick={() => copyText(shortUrl)}>
                                    <Copy />
                                    複製
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </SidebarInset>
            <Toaster theme="system" position="top-center" richColors />
        </SidebarProvider>
    );
}

export default App;

import { lazy, Suspense, useEffect, useState } from 'react';
import Chat from './components/Chat';

// El panel (y sus gráficos) solo se descarga si alguien abre /#admin
const Admin = lazy(() => import('./components/Admin'));

export default function App() {
    const [hash, setHash] = useState(location.hash);
    useEffect(() => {
        const onHash = () => setHash(location.hash);
        addEventListener('hashchange', onHash);
        return () => removeEventListener('hashchange', onHash);
    }, []);

    if (hash === '#admin')
        return (
            <Suspense fallback={null}>
                <Admin />
            </Suspense>
        );

    return (
        <div className="w-full h-screen bg-menta-50">
            <Chat />
        </div>
    );
}

import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';

const appName = import.meta.env.VITE_APP_NAME || 'SI-LAZ Masjid';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
        const hadController = Boolean(navigator.serviceWorker.controller);
        let updateToastShown = false;

        const showUpdateToast = () => {
            if (updateToastShown) return;
            updateToastShown = true;
            toast.info('Versi aplikasi terbaru tersedia', {
                description: 'Muat ulang untuk memakai tampilan dan perbaikan terbaru.',
                duration: Infinity,
                action: {
                    label: 'Muat ulang',
                    onClick: () => window.location.reload(),
                },
            });
        };

        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (hadController) {
                showUpdateToast();
            }
        });

        const attachUpdateCheck = (registration: ServiceWorkerRegistration) => {
            const checkForUpdate = () => {
                if (document.visibilityState === 'visible') {
                    registration.update().catch(() => {
                        // Abaikan error jaringan sementara saat cek pembaruan SW
                    });
                }
            };

            document.addEventListener('visibilitychange', checkForUpdate);
        };

        navigator.serviceWorker
            .register('/build/sw.js', { scope: '/', updateViaCache: 'none' })
            .then(attachUpdateCheck)
            .catch(() => {
                // Fallback jika server belum mengirim header Service-Worker-Allowed: /
                navigator.serviceWorker
                    .register('/build/sw.js', { updateViaCache: 'none' })
                    .then(attachUpdateCheck)
                    .catch(() => {
                        // Abaikan kegagalan registrasi SW di lingkungan non-HTTPS lokal
                    });
            });
    });
}

createInertiaApp({
    title: (title) => (title ? `${title} | ${appName}` : appName),
    resolve: async (name) => {
        const pages = import.meta.glob('./pages/**/*.tsx');
        const loader = pages[`./pages/${name}.tsx`];
        if (!loader) {
            throw new Error(`Halaman Inertia ./pages/${name}.tsx tidak ditemukan.`);
        }
        return await loader();
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <>
                <App {...props} />
                <Toaster position="top-right" richColors closeButton />
            </>
        );
    },
    progress: {
        color: '#D4A574',
    },
});

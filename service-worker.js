const CACHE_NAME = "always-v2"; // Change ce numéro (ex: v3) pour forcer la mise à jour des users

// Fichiers à mettre en cache statique (au cas où le réseau coupe totalement)
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    // Ajoute tes icônes ici si tu veux qu'elles soient hors-ligne
    '/icon-192.png',
    '/icon-512.png'
];

// Installation : Mise en cache des assets de base
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installation...');
    
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[Service Worker] Mise en cache des assets initiaux');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    
    // Force le nouveau SW à devenir actif immédiatement
    self.skipWaiting();
});

// Activation : Nettoyage des anciens caches
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activation...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('[Service Worker] Suppression de l\'ancien cache :', cache);
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
    
    // Prend le contrôle de toutes les pages ouvertes immédiatement
    return self.clients.claim();
});

// Intercepter les requêtes : Stratégie Network First
self.addEventListener('fetch', (event) => {
    // Pour les requêtes de navigation (HTML), on veut toujours le dernier contenu
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    // Si le réseau fonctionne, on met à jour le cache pour le hors-ligne futur
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                    return response;
                })
                .catch(() => {
                    // Si le réseau échoue, on sert le cache
                    return caches.match(event.request);
                })
        );
    } else {
        // Pour les autres assets (images, fonts, etc.), Cache First (plus rapide)
        event.respondWith(
            caches.match(event.request).then((cachedResponse) => {
                return cachedResponse || fetch(event.request);
            })
        );
    }
});

// Gestion du message de mise à jour venant de la page
self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
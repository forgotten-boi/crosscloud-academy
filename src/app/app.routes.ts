import { Routes } from '@angular/router';

/**
 * Tabs hold the browsing surfaces; detail pages sit outside them so a topic
 * opens full-screen with a back button regardless of which tab linked to it.
 * Every page is lazily loaded — the content JSON is fetched on demand too, so
 * the initial bundle stays small.
 */
export const routes: Routes = [
  {
    path: 'tabs',
    loadComponent: () => import('./pages/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'domains',
        loadComponent: () => import('./pages/domains/domains.page').then((m) => m.DomainsPage),
      },
      {
        path: 'map',
        loadComponent: () => import('./pages/map/map.page').then((m) => m.MapPage),
      },
      {
        path: 'toolkit',
        loadComponent: () => import('./pages/toolkit/toolkit.page').then((m) => m.ToolkitPage),
      },
      {
        path: 'saved',
        loadComponent: () => import('./pages/saved/saved.page').then((m) => m.SavedPage),
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },
  {
    path: 'domain/:domainId',
    loadComponent: () => import('./pages/domain/domain.page').then((m) => m.DomainPage),
  },
  {
    path: 'topic/:topicId',
    loadComponent: () => import('./pages/topic/topic.page').then((m) => m.TopicPage),
  },
  {
    path: 'mapping/:mappingId',
    loadComponent: () => import('./pages/mapping/mapping.page').then((m) => m.MappingPage),
  },
  {
    path: 'playbook/:playbookId',
    loadComponent: () => import('./pages/playbook/playbook.page').then((m) => m.PlaybookPage),
  },
  {
    path: 'cli',
    loadComponent: () => import('./pages/cli/cli.page').then((m) => m.CliPage),
  },
  {
    path: 'glossary',
    loadComponent: () => import('./pages/glossary/glossary.page').then((m) => m.GlossaryPage),
  },
  {
    path: 'search',
    loadComponent: () => import('./pages/search/search.page').then((m) => m.SearchPage),
  },
  { path: '', redirectTo: 'tabs/home', pathMatch: 'full' },
  { path: '**', redirectTo: 'tabs/home' },
];

import './styles.css';
import { App } from './ui/app';
import { DemoSource } from './data/demo';
import { TmdbSource } from './data/tmdb';

const key = import.meta.env.VITE_TMDB_API_KEY as string | undefined;
const source = key ? new TmdbSource(key) : new DemoSource();

if (source.demo) document.getElementById('demo-banner')!.hidden = false;

new App(document.getElementById('app')!, source).start();

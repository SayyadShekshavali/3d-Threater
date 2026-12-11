import { TheatreScene } from './components/three/TheatreScene';
import { TheatreHUD } from './components/hud/TheatreHUD';

export function App() {
  return (
    <main>
      <TheatreScene />
      <TheatreHUD />
    </main>
  );
}

export default App;

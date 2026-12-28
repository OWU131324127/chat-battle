import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 3000;
const here = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.use(express.static(path.join(here, 'public')));

app.listen(port, '0.0.0.0', () => {
  console.log('Storybook RPG is listening on port ' + port);
});

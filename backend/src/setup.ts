import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

export function configure(app: INestApplication) {
  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  // Liste explicite : aucune origine web n'est acceptée par défaut.
  const origins = (process.env.CORS_ORIGINS ?? '').split(',').map(o => o.trim()).filter(Boolean);
  app.enableCors({ origin: origins, methods: ['GET', 'POST', 'DELETE'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
}

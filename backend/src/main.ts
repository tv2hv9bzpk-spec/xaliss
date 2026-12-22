import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configure } from './setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configure(app);
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder().setTitle('Xaliss API').setVersion('1.0').addBearerAuth().build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  }
  await app.listen(process.env.PORT || 3000);
}
bootstrap();

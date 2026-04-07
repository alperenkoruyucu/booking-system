import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BookingsModule } from "./bookings/bookings.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    BookingsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

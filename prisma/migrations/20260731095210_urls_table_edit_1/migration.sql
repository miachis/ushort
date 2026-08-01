/*
  Warnings:

  - A unique constraint covering the columns `[longUrl]` on the table `Urls` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Urls_longUrl_key" ON "Urls"("longUrl");

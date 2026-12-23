ALTER TABLE "Product" ADD CHECK ("stock" >= 0), ADD CHECK ("price" BETWEEN 0 AND 400000);
ALTER TABLE "OrderItem" ADD CHECK ("quantity" > 0);
INSERT INTO "Product" (title, artist, genre, price, stock) VALUES
('Solar Drift','Mira Vale','Ambient',2800,8),
('Off Grid','The Intervals','Jazz',3200,3),
('Tidal Form','Echo Field','Electronic',2600,7),
('After Hours','June Ellis','Soul',3400,2),
('Soft Focus','Mira Vale','Ambient',2900,5),
('Frequency','Studio North','Electronic',2400,9),
('Blue Notes','Oren Trio','Jazz',3100,0),
('Slow Motion','Elio Grey','Soul',2700,4);

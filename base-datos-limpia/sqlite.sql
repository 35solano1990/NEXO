-- Réplica estructural limpia. No contiene datos originales.

-- Instalar una sola vez en una base nueva. No borra tablas.

PRAGMA foreign_keys = ON;

BEGIN;

CREATE TABLE "servicios__Agencias" (
  "cod_agencia" decimal(2,0) NOT NULL,
  "Nom_agencia" varchar(20) NOT NULL,
  PRIMARY KEY ("cod_agencia")
);

CREATE TABLE "servicios__agencias_region" (
  "cod_agencia" decimal(2,0) NOT NULL,
  "cod_region" int NOT NULL,
  PRIMARY KEY ("cod_agencia"),
  FOREIGN KEY ("cod_region") REFERENCES "servicios__Regiones" ("idRegion"),
  FOREIGN KEY ("cod_agencia") REFERENCES "servicios__Agencias" ("cod_agencia")
);

CREATE TABLE "servicios__clientes2" (
  "cta_cte" decimal(8,0) NOT NULL,
  "nom_usuario" varchar(50) NOT NULL,
  "dir_usuario" varchar(95) NOT NULL,
  "cod_agencia" decimal(2,0) NOT NULL,
  "cod_tipo_usua" decimal(2,0) NOT NULL,
  "cod_uso_local" decimal(2,0) NOT NULL,
  PRIMARY KEY ("cta_cte"),
  FOREIGN KEY ("cod_agencia") REFERENCES "servicios__Agencias" ("cod_agencia"),
  FOREIGN KEY ("cod_agencia") REFERENCES "servicios__agencias_region" ("cod_agencia"),
  FOREIGN KEY ("cod_tipo_usua") REFERENCES "servicios__tipo_usua2" ("cod_tipo"),
  FOREIGN KEY ("cod_uso_local") REFERENCES "servicios__USOS_DE_LOCAL" ("COD_USO")
);

CREATE TABLE "servicios__conceptos" (
  "idconcepto" decimal(3,0) NOT NULL,
  "cod_rebaja" numeric(3,0),
  "descripcion" varchar(50),
  "cod_iva" numeric(1,0) NOT NULL,
  PRIMARY KEY ("idconcepto")
);

CREATE TABLE "servicios__Cuenta_Corriente" (
  "idcargo" INTEGER PRIMARY KEY,
  "cta_cte" decimal(8,0) NOT NULL,
  "ano_facturac" decimal(4,0) NOT NULL,
  "mes_facturac" decimal(2,0) NOT NULL,
  "cod_cargo" decimal(3,0) NOT NULL,
  "tip_registro" decimal(1,0) NOT NULL,
  "cod_est_cta" decimal(1,0) NOT NULL,
  "val_cargo" decimal(9,2) NOT NULL,
  "val_iva" decimal(9,2),
  "fec_vencim" timestamp,
  "fec_cargo" timestamp,
  "Saldo" decimal(9,2) DEFAULT 0 NOT NULL,
  FOREIGN KEY ("cta_cte") REFERENCES "servicios__clientes2" ("cta_cte"),
  FOREIGN KEY ("cod_cargo") REFERENCES "servicios__conceptos" ("idconcepto")
);

CREATE TABLE "servicios__Cuenta_pagada" (
  "idpago" INTEGER PRIMARY KEY,
  "cta_cte" decimal(8,0) NOT NULL,
  "ano_facturac" decimal(4,0) NOT NULL,
  "mes_facturac" decimal(2,0) NOT NULL,
  "cod_cargo" decimal(3,0) NOT NULL,
  "tip_registro" decimal(1,0) NOT NULL,
  "cod_est_cta" decimal(1,0) NOT NULL,
  "val_cargo" decimal(9,2) NOT NULL,
  "val_iva" decimal(9,2),
  "fec_vencim" timestamp,
  "fec_cargo" timestamp,
  "fec_pago" timestamp,
  FOREIGN KEY ("cta_cte") REFERENCES "servicios__clientes2" ("cta_cte"),
  FOREIGN KEY ("cod_cargo") REFERENCES "servicios__conceptos" ("idconcepto")
);

CREATE TABLE "servicios__lec_historico_amss" (
  "cta_cte" decimal(8,0) NOT NULL,
  "ano_facturac" decimal(4,0) NOT NULL,
  "mes_facturac" decimal(2,0) NOT NULL,
  "lec_actual" decimal(8,0),
  "cod_lector" char(4),
  "fec_servicio" char(10),
  "cod_digitador" char(4),
  "act_consumo" decimal(6,0),
  "fac_consumo" decimal(6,0),
  "cla_consumo" decimal(2,0),
  "est_servicio" char(1),
  "est_medidor" char(1),
  "tip_consumo" char(1),
  "cod_obs1" char(3),
  "cod_obs2" char(3),
  "num_medidor" decimal(11,0),
  "otro" char(10),
  PRIMARY KEY ("cta_cte", "ano_facturac", "mes_facturac"),
  FOREIGN KEY ("cta_cte") REFERENCES "servicios__clientes2" ("cta_cte")
);

CREATE TABLE "servicios__morosos" (
  "cuenta" decimal(8,0) NOT NULL,
  "saldo" decimal(8,2) NOT NULL,
  "rangoMora" int NOT NULL,
  PRIMARY KEY ("cuenta"),
  FOREIGN KEY ("cuenta") REFERENCES "servicios__clientes2" ("cta_cte"),
  FOREIGN KEY ("rangoMora") REFERENCES "servicios__rangosMora" ("idrango")
);

CREATE TABLE "servicios__rangosMora" (
  "idrango" int NOT NULL,
  "diaInicial" int,
  "diaFinal" int,
  "Descripción" varchar(20) NOT NULL,
  PRIMARY KEY ("idrango")
);

CREATE TABLE "servicios__Regiones" (
  "idRegion" int NOT NULL,
  "NombreRegion" varchar(30) NOT NULL,
  PRIMARY KEY ("idRegion")
);

CREATE TABLE "servicios__tipo_usua2" (
  "cod_tipo" decimal(2,0) NOT NULL,
  "descripcion" varchar(25),
  PRIMARY KEY ("cod_tipo")
);

CREATE TABLE "servicios__USOS_DE_LOCAL" (
  "COD_USO" decimal(2,0) NOT NULL,
  "DESCRIPCION" varchar(40) NOT NULL,
  PRIMARY KEY ("COD_USO")
);

CREATE TABLE "northwind__CustomerDemographics" (
  "CustomerTypeID" char(10) NOT NULL,
  "CustomerDesc" text,
  PRIMARY KEY ("CustomerTypeID")
);

CREATE TABLE "northwind__Region" (
  "RegionID" int NOT NULL,
  "RegionDescription" char(50) NOT NULL,
  PRIMARY KEY ("RegionID")
);

CREATE TABLE "northwind__Employees" (
  "EmployeeID" INTEGER PRIMARY KEY,
  "LastName" varchar(20) NOT NULL,
  "FirstName" varchar(10) NOT NULL,
  "Title" varchar(30),
  "TitleOfCourtesy" varchar(25),
  "BirthDate" timestamp,
  "HireDate" timestamp,
  "Address" varchar(60),
  "City" varchar(15),
  "Region" varchar(15),
  "PostalCode" varchar(10),
  "Country" varchar(15),
  "HomePhone" varchar(24),
  "Extension" varchar(4),
  "Photo" BLOB,
  "Notes" text,
  "ReportsTo" int,
  "PhotoPath" varchar(255),
  CHECK ("BirthDate" < CURRENT_DATE),
  FOREIGN KEY ("ReportsTo") REFERENCES "northwind__Employees" ("EmployeeID")
);

CREATE TABLE "northwind__Categories" (
  "CategoryID" INTEGER PRIMARY KEY,
  "CategoryName" varchar(15) NOT NULL,
  "Description" text,
  "Picture" BLOB
);

CREATE TABLE "northwind__Customers" (
  "CustomerID" char(5) NOT NULL,
  "CompanyName" varchar(40) NOT NULL,
  "ContactName" varchar(30),
  "ContactTitle" varchar(30),
  "Address" varchar(60),
  "City" varchar(15),
  "Region" varchar(15),
  "PostalCode" varchar(10),
  "Country" varchar(15),
  "Phone" varchar(24),
  "Fax" varchar(24),
  PRIMARY KEY ("CustomerID")
);

CREATE TABLE "northwind__Shippers" (
  "ShipperID" INTEGER PRIMARY KEY,
  "CompanyName" varchar(40) NOT NULL,
  "Phone" varchar(24)
);

CREATE TABLE "northwind__Suppliers" (
  "SupplierID" INTEGER PRIMARY KEY,
  "CompanyName" varchar(40) NOT NULL,
  "ContactName" varchar(30),
  "ContactTitle" varchar(30),
  "Address" varchar(60),
  "City" varchar(15),
  "Region" varchar(15),
  "PostalCode" varchar(10),
  "Country" varchar(15),
  "Phone" varchar(24),
  "Fax" varchar(24),
  "HomePage" text
);

CREATE TABLE "northwind__Orders" (
  "OrderID" INTEGER PRIMARY KEY,
  "CustomerID" char(5),
  "EmployeeID" int,
  "OrderDate" timestamp,
  "RequiredDate" timestamp,
  "ShippedDate" timestamp,
  "ShipVia" int,
  "Freight" numeric(19,4) DEFAULT 0,
  "ShipName" varchar(40),
  "ShipAddress" varchar(60),
  "ShipCity" varchar(15),
  "ShipRegion" varchar(15),
  "ShipPostalCode" varchar(10),
  "ShipCountry" varchar(15),
  FOREIGN KEY ("CustomerID") REFERENCES "northwind__Customers" ("CustomerID"),
  FOREIGN KEY ("EmployeeID") REFERENCES "northwind__Employees" ("EmployeeID"),
  FOREIGN KEY ("ShipVia") REFERENCES "northwind__Shippers" ("ShipperID")
);

CREATE TABLE "northwind__Products" (
  "ProductID" INTEGER PRIMARY KEY,
  "ProductName" varchar(40) NOT NULL,
  "SupplierID" int,
  "CategoryID" int,
  "QuantityPerUnit" varchar(20),
  "UnitPrice" numeric(19,4) DEFAULT 0,
  "UnitsInStock" smallint DEFAULT 0,
  "UnitsOnOrder" smallint DEFAULT 0,
  "ReorderLevel" smallint DEFAULT 0,
  "Discontinued" boolean DEFAULT false NOT NULL,
  CHECK ("UnitPrice" >= 0),
  CHECK ("ReorderLevel" >= 0),
  CHECK ("UnitsInStock" >= 0),
  CHECK ("UnitsOnOrder" >= 0),
  FOREIGN KEY ("CategoryID") REFERENCES "northwind__Categories" ("CategoryID"),
  FOREIGN KEY ("SupplierID") REFERENCES "northwind__Suppliers" ("SupplierID")
);

CREATE TABLE "northwind__Order Details" (
  "OrderID" int NOT NULL,
  "ProductID" int NOT NULL,
  "UnitPrice" numeric(19,4) DEFAULT 0 NOT NULL,
  "Quantity" smallint DEFAULT 1 NOT NULL,
  "Discount" real DEFAULT 0 NOT NULL,
  PRIMARY KEY ("OrderID", "ProductID"),
  CHECK ("Discount" BETWEEN 0 AND 1),
  CHECK ("Quantity" > 0),
  CHECK ("UnitPrice" >= 0),
  FOREIGN KEY ("OrderID") REFERENCES "northwind__Orders" ("OrderID"),
  FOREIGN KEY ("ProductID") REFERENCES "northwind__Products" ("ProductID")
);

CREATE TABLE "northwind__CustomerCustomerDemo" (
  "CustomerID" char(5) NOT NULL,
  "CustomerTypeID" char(10) NOT NULL,
  PRIMARY KEY ("CustomerID", "CustomerTypeID"),
  FOREIGN KEY ("CustomerTypeID") REFERENCES "northwind__CustomerDemographics" ("CustomerTypeID"),
  FOREIGN KEY ("CustomerID") REFERENCES "northwind__Customers" ("CustomerID")
);

CREATE TABLE "northwind__Territories" (
  "TerritoryID" varchar(20) NOT NULL,
  "TerritoryDescription" char(50) NOT NULL,
  "RegionID" int NOT NULL,
  PRIMARY KEY ("TerritoryID"),
  FOREIGN KEY ("RegionID") REFERENCES "northwind__Region" ("RegionID")
);

CREATE TABLE "northwind__EmployeeTerritories" (
  "EmployeeID" int NOT NULL,
  "TerritoryID" varchar(20) NOT NULL,
  PRIMARY KEY ("EmployeeID", "TerritoryID"),
  FOREIGN KEY ("EmployeeID") REFERENCES "northwind__Employees" ("EmployeeID"),
  FOREIGN KEY ("TerritoryID") REFERENCES "northwind__Territories" ("TerritoryID")
);

CREATE TABLE "sucursales__address" (
  "address_id" smallint NOT NULL,
  "address" varchar(50) NOT NULL,
  "address2" varchar(50),
  "district" varchar(20) NOT NULL,
  "city_id" smallint NOT NULL,
  "postal_code" varchar(10),
  "phone" varchar(20) NOT NULL,
  "last_update" timestamp,
  PRIMARY KEY ("address_id"),
  FOREIGN KEY ("city_id") REFERENCES "sucursales__city" ("city_id")
);

CREATE TABLE "sucursales__city" (
  "city_id" smallint NOT NULL,
  "city" varchar(50) NOT NULL,
  "country_id" smallint NOT NULL,
  "last_update" timestamp,
  PRIMARY KEY ("city_id"),
  FOREIGN KEY ("country_id") REFERENCES "sucursales__country" ("country_id")
);

CREATE TABLE "sucursales__country" (
  "country_id" smallint NOT NULL,
  "country" varchar(50) NOT NULL,
  "last_update" timestamp,
  PRIMARY KEY ("country_id")
);

CREATE TABLE "sucursales__customer" (
  "customer_id" smallint NOT NULL,
  "store_id" smallint NOT NULL,
  "first_name" varchar(45) NOT NULL,
  "last_name" varchar(45) NOT NULL,
  "email" varchar(50),
  "address_id" smallint NOT NULL,
  "active" boolean NOT NULL,
  "create_date" timestamp NOT NULL,
  "last_update" timestamp,
  PRIMARY KEY ("customer_id"),
  FOREIGN KEY ("address_id") REFERENCES "sucursales__address" ("address_id"),
  FOREIGN KEY ("store_id") REFERENCES "sucursales__store" ("store_id")
);

CREATE TABLE "sucursales__staff" (
  "staff_id" smallint NOT NULL,
  "first_name" varchar(45) NOT NULL,
  "last_name" varchar(45) NOT NULL,
  "address_id" smallint NOT NULL,
  "picture" BLOB,
  "email" varchar(50),
  "store_id" smallint NOT NULL,
  "active" boolean NOT NULL,
  "username" varchar(16) NOT NULL,
  "password_hash" text,
  "last_update" timestamp NOT NULL,
  PRIMARY KEY ("staff_id"),
  FOREIGN KEY ("address_id") REFERENCES "sucursales__address" ("address_id"),
  FOREIGN KEY ("store_id") REFERENCES "sucursales__store" ("store_id")
);

CREATE TABLE "sucursales__store" (
  "store_id" smallint NOT NULL,
  "manager_staff_id" smallint NOT NULL,
  "address_id" smallint NOT NULL,
  "last_update" timestamp NOT NULL,
  PRIMARY KEY ("store_id"),
  FOREIGN KEY ("address_id") REFERENCES "sucursales__address" ("address_id"),
  FOREIGN KEY ("manager_staff_id") REFERENCES "sucursales__staff" ("staff_id") DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE "viajes__Agencia" (
  "IdAgencia" INTEGER PRIMARY KEY,
  "Nombre" varchar(30) NOT NULL,
  "Direccion" varchar(50) NOT NULL,
  "Telefono" varchar(8) NOT NULL,
  "Descripcion" varchar(25) NOT NULL
);

CREATE TABLE "viajes__Origen" (
  "IdOrigen" int NOT NULL,
  "Descripcion" varchar(50),
  PRIMARY KEY ("IdOrigen")
);

CREATE TABLE "viajes__Destino" (
  "IdDestino" INTEGER PRIMARY KEY,
  "Descripcion" varchar(50) NOT NULL
);

CREATE TABLE "viajes__Vuelo" (
  "Id_Vuelo" int NOT NULL,
  "N_Vuelo" int,
  "IdOrigen" int,
  "Id_Description" int,
  "Precio_Vuelo" numeric(12,2),
  PRIMARY KEY ("Id_Vuelo"),
  FOREIGN KEY ("IdOrigen") REFERENCES "viajes__Origen" ("IdOrigen")
);

CREATE TABLE "viajes__Viajes" (
  "IdViajes" INTEGER PRIMARY KEY,
  "IdDestino" int,
  "Fecha_Salida" date,
  "Fecha_Entrada" date,
  "Precio_Viajes" numeric(12,2),
  "Id_Vuelo" int,
  CHECK ("Fecha_Entrada" >= "Fecha_Salida"),
  FOREIGN KEY ("IdDestino") REFERENCES "viajes__Destino" ("IdDestino"),
  FOREIGN KEY ("Id_Vuelo") REFERENCES "viajes__Vuelo" ("Id_Vuelo")
);

CREATE TABLE "viajes__Transporte" (
  "IdTransporte" varchar(30) NOT NULL,
  "TipodeTransporte" varchar(25),
  "Cantidad_Pasajeros" int,
  "Precio_Transporte" numeric(12,2),
  "IdConductor" varchar(50),
  "Placa" varchar(15),
  PRIMARY KEY ("IdTransporte"),
  CHECK ("Cantidad_Pasajeros" >= 0)
);

CREATE TABLE "viajes__Cliente" (
  "IdCliente" INTEGER PRIMARY KEY,
  "Nombre" varchar(25),
  "Apellido" varchar(25),
  "Fecha_Nac" date,
  "Direccion" varchar(80),
  "Telefono" varchar(8),
  "Correo" varchar(254),
  "DUI" varchar(9) NOT NULL,
  "Sexo" char(1),
  "Edad" int,
  CHECK ("Edad" >= 0)
);

CREATE TABLE "conta__empleado" (
  "Idempleado" INTEGER PRIMARY KEY,
  "nombre" varchar(60) NOT NULL,
  "direccion" varchar(90) NOT NULL,
  "DUI" varchar(9)
);

CREATE TABLE "tareas__task" (
  "id" INTEGER PRIMARY KEY,
  "title" varchar(255) NOT NULL,
  "description" text,
  "created_at" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE VIEW "northwind__ventas_producto_anio" AS
SELECT p."ProductID", p."ProductName", CAST(strftime('%Y', o."OrderDate") AS INTEGER) AS anio, SUM(d."Quantity" * d."UnitPrice") AS venta_bruta
FROM "northwind__Orders" o JOIN "northwind__Order Details" d ON d."OrderID"=o."OrderID" JOIN "northwind__Products" p ON p."ProductID"=d."ProductID"
GROUP BY p."ProductID", p."ProductName", CAST(strftime('%Y', o."OrderDate") AS INTEGER);

CREATE VIEW "northwind__ventas_categoria_anio" AS
SELECT c."CategoryID", c."CategoryName", CAST(strftime('%Y', o."OrderDate") AS INTEGER) AS anio, SUM(d."Quantity" * d."UnitPrice") AS venta_bruta
FROM "northwind__Orders" o JOIN "northwind__Order Details" d ON d."OrderID"=o."OrderID" JOIN "northwind__Products" p ON p."ProductID"=d."ProductID" JOIN "northwind__Categories" c ON c."CategoryID"=p."CategoryID"
GROUP BY c."CategoryID", c."CategoryName", CAST(strftime('%Y', o."OrderDate") AS INTEGER);

CREATE VIEW "servicios__saldo_por_cliente" AS
SELECT c."cta_cte", c."nom_usuario", COALESCE(SUM(m."Saldo"),0) AS saldo
FROM "servicios__clientes2" c LEFT JOIN "servicios__Cuenta_Corriente" m ON m."cta_cte"=c."cta_cte"
GROUP BY c."cta_cte", c."nom_usuario";

COMMIT;

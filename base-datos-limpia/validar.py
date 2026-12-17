"""Prueba local sin dependencias; no modifica ninguna base existente."""
from pathlib import Path
import sqlite3
con=sqlite3.connect(':memory:')
con.executescript(Path(__file__).with_name('sqlite.sql').read_text(encoding='utf-8'))
assert con.execute('PRAGMA foreign_keys').fetchone()[0]==1
assert con.execute("SELECT count(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchone()[0]==40
assert con.execute("SELECT count(*) FROM sqlite_master WHERE type='view'").fetchone()[0]==3
assert not con.execute('PRAGMA foreign_key_check').fetchall()
for (t,) in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchall():
    assert con.execute('SELECT count(*) FROM "'+t.replace('"','""')+'"').fetchone()[0]==0
# Test FK, generated ID, defaults, amounts, view joins, and cyclic relation.
con.execute('BEGIN')
con.execute('INSERT INTO "northwind__Categories" ("CategoryName") VALUES (?)',('Categoría ficticia',))
con.execute('INSERT INTO "northwind__Products" ("ProductName","CategoryID","UnitPrice") VALUES (?,?,?)',('Producto ficticio',1,10))
con.execute('INSERT INTO "northwind__Orders" ("OrderDate") VALUES (?)',('2026-01-01',))
con.execute('INSERT INTO "northwind__Order Details" ("OrderID","ProductID","UnitPrice","Quantity") VALUES (1,1,10,3)')
assert con.execute('SELECT venta_bruta FROM "northwind__ventas_producto_anio"').fetchone()[0]==30
assert con.execute('SELECT venta_bruta FROM "northwind__ventas_categoria_anio"').fetchone()[0]==30
for sql in ['INSERT INTO "northwind__Order Details" ("OrderID","ProductID","UnitPrice","Quantity") VALUES (999,1,10,1)','INSERT INTO "northwind__Products" ("ProductName","UnitPrice") VALUES (\'Prueba\',-1)']:
    try:con.execute(sql)
    except sqlite3.IntegrityError:pass
    else:raise AssertionError('Se aceptó una operación inválida')
con.execute('INSERT INTO "servicios__Agencias" VALUES (1,\'Agencia ficticia\')')
con.execute('INSERT INTO "servicios__Regiones" VALUES (1,\'Región ficticia\')')
con.execute('INSERT INTO "servicios__agencias_region" VALUES (1,1)')
con.execute('INSERT INTO "servicios__tipo_usua2" VALUES (1,\'Tipo ficticio\')')
con.execute('INSERT INTO "servicios__USOS_DE_LOCAL" VALUES (1,\'Uso ficticio\')')
con.execute('INSERT INTO "servicios__conceptos" VALUES (1,NULL,\'Cargo ficticio\',0)')
con.execute('INSERT INTO "servicios__clientes2" VALUES (1,\'Cliente ficticio\',\'Dirección ficticia\',1,1,1)')
con.execute('INSERT INTO "servicios__Cuenta_Corriente" (cta_cte,ano_facturac,mes_facturac,cod_cargo,tip_registro,cod_est_cta,val_cargo,"Saldo") VALUES (1,2026,1,1,1,1,100,60)')
assert con.execute('SELECT saldo FROM "servicios__saldo_por_cliente"').fetchone()[0]==60
con.execute('INSERT INTO "sucursales__country" VALUES (1,\'País ficticio\',NULL)')
con.execute('INSERT INTO "sucursales__city" VALUES (1,\'Ciudad ficticia\',1,NULL)')
con.execute('INSERT INTO "sucursales__address" VALUES (1,\'Dirección ficticia\',NULL,\'Distrito\',1,NULL,\'0000\',NULL)')
con.execute('INSERT INTO "sucursales__store" VALUES (1,1,1,CURRENT_TIMESTAMP)')
con.execute('INSERT INTO "sucursales__staff" (staff_id,first_name,last_name,address_id,store_id,active,username,last_update) VALUES (1,\'Empleado\',\'Ficticio\',1,1,1,\'prueba\',CURRENT_TIMESTAMP)')
assert not con.execute('PRAGMA foreign_key_check').fetchall()
con.rollback()
assert con.execute('SELECT count(*) FROM "servicios__clientes2"').fetchone()[0]==0
print('OK: 40 tablas vacías, 3 vistas, integridad referencial, identidad, restricciones y pruebas de ventas, saldo y sucursales.')

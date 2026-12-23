# Identidad del generador

El sitio conserva su identidad al cambiar de festividad. El gorro rojo pertenece al personaje y no define el color de los controles.

| Uso | Color | Aplicación |
| --- | --- | --- |
| Principal | Menta `#ADEDC7` | Fondo de bienvenida y superficies de marca |
| Acento | Dorado `#EDBB68` | Única acción destacada del paso actual |
| Tinta | `#202832` | Texto, contornos y foco de teclado |
| Papel | `#FFFFFF` | Editor y lectura |
| Reserva | Lila `#D1ADED` | Puede sustituir al menta en otra temporada |

La tinta sobre menta tiene una relación de contraste de 11,14 a 1. Sobre dorado alcanza 8,44 a 1. Evita el texto blanco sobre los pasteles. Delimita el botón dorado con un borde de tinta porque su relleno se distingue poco del menta. Usa un anillo de foco separado del borde.

## Acciones

En la portada destaca «Escribir una carta». En el editor destaca «Generar enlace» y presenta «Vista previa» como control de texto subrayado. Tras guardar, sustituye la acción principal por «Copiar enlace». Confirma la copia junto al botón. Evita duplicar la acción visible en la navegación.

## Movimiento

El pingüino baila de pie mientras está visible en la portada. Conserva el gorro de fiesta. Permite llegar directamente al formulario sin completar la animación. Detén el renderizado fuera de pantalla y respeta la preferencia de movimiento reducido. Si se usa una captura como alternativa, carga solo la imagen cuando el visor no sea necesario.

La copia web requiere MeshoptDecoder. Para regenerarla desde la raíz con gltfpack instalado:

```sh
gltfpack -i assets/pinguino-navidad.glb -o public/assets/models/optimized/pinguino-navidad.glb -cc -kn -noq
```

## Aplicación en el mockup

Usar Nunito y fondos planos. Mantener el mismo color en todo el título. El paisaje costero combina hielo y mar sin pinos. El pingüino lleva gorro de fiesta en la portada y baila sin tumbarse. Reservar el gorro navideño para la estampilla de la postal. La postal usa esquinas continuas. El selector de tema ofrece únicamente Navidad por ahora.

## Recepción

Al entrar, mostrar el sobre cerrado en silencio. Permitir elegir si sonará la música al abrirlo. Generar la melodía con Web Audio tras el gesto de apertura y detenerla al cerrar. En el sitio, sustituir los destellos por nieve en caída suave y mantenerla quieta si se solicita movimiento reducido.

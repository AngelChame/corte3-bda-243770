export const metadata = {
  title: 'Clínica Segura | BDA',
  description: 'Sistema de Veterinaria Seguro - Corte 3',
}
import './globals.css'
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}

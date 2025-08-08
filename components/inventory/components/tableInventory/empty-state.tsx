"use client"

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="text-gray-400 mb-4">
        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2 2v-5m16 0h-5.5a2 2 0 00-2 0H4" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">No hay componentes disponibles</h3>
      <p className="text-gray-500 max-w-md">
        No se encontraron componentes de inventario. Verifica que los datos se estén cargando correctamente desde la base de datos.
      </p>
      <button
        onClick={() => window.location.reload()}
        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      >
        Recargar página
      </button>
    </div>
  )
}
"use client"

export function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center animate-pulse">
      <div className="text-gray-400 mb-4">
        <svg className="w-16 h-16 mx-auto animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v4m0 8v4m8-8h-4m-8 0H4m15.31-6.31l-2.83 2.83M6.34 6.34l2.83 2.83m0 5.66l-2.83 2.83m11.31-2.83l-2.83-2.83"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">Cargando componentes...</h3>
      <p className="text-gray-500 max-w-md">
        Estamos obteniendo la información desde la base de datos. Por favor espera un momento.
      </p>
    </div>
  )
}

/**
 * 
 * Proyecto de Cátedra: Pokémon Bank 
 */

var app = angular.module('bancoApp', []);

app.controller('BancoController', ['$scope', function($scope) {
    
    // CONTROL DE AUTENTICACIÓN 
    $scope.sesionActiva = false;
    $scope.pinIngresado = "";
    $scope.pinVisual = "";
    const PIN_CORRECTO = "2026"; 

    // PERSISTENCIA Y OBJETOS DE CONTROL FINANCIERO 
    const datosPorDefecto = {
        usuario: "Entrenador Maestro UDB",
        saldo: 1250.00,
        totales: { deposito: 1250.00, retiro: 0.00 },
        historial: [
            { fecha: new Date().toLocaleString(), tipo: "Deposito", monto: 1250.00 }
        ]
    };

    $scope.cuenta = JSON.parse(localStorage.getItem('pk_bank_cuenta')) || angular.copy(datosPorDefecto);

    let miGrafico = null; 

    // Teclado Numérico
    $scope.presionarNumero = function(num) {
        if ($scope.pinIngresado.length < 4) {
            $scope.pinIngresado += num;
            $scope.pinVisual += "•"; 
        }
    };

    $scope.limpiarPIN = function() {
        $scope.pinIngresado = "";
        $scope.pinVisual = "";
    };

    $scope.verificarPIN = function() {
        if ($scope.pinIngresado === PIN_CORRECTO) {
            $scope.sesionActiva = true;
            $scope.limpiarPIN();
            setTimeout(inicializarGrafico, 150);
        } else {
            alert("❌ PIN de seguridad incorrecto. Intente nuevamente.");
            $scope.limpiarPIN();
        }
    };

    $scope.cerrarSesion = function() {
        $scope.sesionActiva = false;
        if (miGrafico) { 
            miGrafico.destroy(); 
            miGrafico = null; 
        }
    };

    /**
     * FUNCIÓN PARA RESETEAR DATOS POR DEFECTO
     */
    $scope.resetearDatos = function() {
        if (confirm("¿Está seguro de que desea reiniciar todos los saldos e historial al estado inicial de fábrica?")) {
            localStorage.removeItem('pk_bank_cuenta');
            $scope.cuenta = angular.copy(datosPorDefecto);
            actualizarGrafico();
            alert("🔄 Los datos han sido restablecidos con éxito.");
        }
    };

    /**
     * MÓDULO OPERATIVO CON VALIDACIONES MEJORADAS
     */
    $scope.nuevaTransaccion = { tipo: "Deposito", monto: null };

    $scope.ejecutarTransaccion = function() {
        let monto = $scope.nuevaTransaccion.monto;

        // Validación 1: Montos nulos, negativos o cero
        if (!monto || monto <= 0) {
            alert("⚠️ Por favor, ingrese un monto válido y mayor a cero.");
            return;
        }

        // Validación 2: Límite lógico de control por operación para no romper el diseño
        if (monto > 10000) {
            alert("❌ Control de Riesgo: El monto máximo permitido por transacción es de $10,000.00.");
            return;
        }

        // Validación 3: Fondos insuficientes
        if ($scope.nuevaTransaccion.tipo === "Retiro" && monto > $scope.cuenta.saldo) {
            alert("❌ Fondos insuficientes. La transacción fue denegada por el banco.");
            return;
        }

        // Procesamiento matemático de datos calificados
        if ($scope.nuevaTransaccion.tipo === "Deposito") {
            $scope.cuenta.saldo += monto;
            $scope.cuenta.totales.deposito += monto;
        } else {
            $scope.cuenta.saldo -= monto;
            $scope.cuenta.totales.retiro += monto;
        }

        // Inserción en el historial
        $scope.cuenta.historial.unshift({
            fecha: new Date().toLocaleString(),
            tipo: $scope.nuevaTransaccion.tipo,
            monto: monto
        });

        // Persistencia local inmediata
        localStorage.setItem('pk_bank_cuenta', JSON.stringify($scope.cuenta));
        actualizarGrafico();
        
        $scope.nuevaTransaccion.monto = null;
        alert("✨ Transacción procesada y auditada con éxito.");
    };

    /**
     * GRÁFICA MULTICOLOR OPTIMIZADA (CHART.JS)
     */
    function inicializarGrafico() {
        const ctx = document.getElementById('bancoChart');
        if (!ctx) return;

        miGrafico = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Depósitos Acumulados ($)', 'Retiros Acumulados ($)'],
                datasets: [{
                    data: [$scope.cuenta.totales.deposito, $scope.cuenta.totales.retiro],
                    backgroundColor: ['#00e676', '#ff1744'], 
                    borderColor: '#1e1e1e',
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { 
                        position: 'bottom',
                        labels: {
                            color: '#ffffff',
                            font: { family: 'Inter', weight: '600', size: 11 }
                        }
                    }
                }
            }
        });
    }

    function actualizarGrafico() {
        if (miGrafico) {
            miGrafico.data.datasets[0].data = [$scope.cuenta.totales.deposito, $scope.cuenta.totales.retiro];
            miGrafico.update();
        }
    }

    /**
     * GENERACIÓN DE REPORTES (JSPDF)
     */
    $scope.exportarPDF = function() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.setFillColor(44, 62, 80);
        doc.rect(0, 0, 210, 35, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("POKÉMON BANK S.A.", 15, 23);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Estado de Cuenta Digital - Proyecto de Cátedra", 120, 23);

        doc.setTextColor(44, 62, 80);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Resumen de Cuenta:", 15, 50);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Cliente Asociado: ${$scope.cuenta.usuario}`, 15, 58);
        doc.text(`Saldo Total Disponible: $${$scope.cuenta.saldo.toFixed(2)}`, 15, 65);
        doc.text(`Fecha de Emisión del Reporte: ${new Date().toLocaleDateString()}`, 15, 72);

        doc.setFont("helvetica", "bold");
        doc.text("Historial Detallado de Movimientos:", 15, 87);
        
        doc.setFillColor(240, 240, 240);
        doc.rect(15, 92, 180, 8, 'F');
        doc.text("Fecha / Hora", 18, 97);
        doc.text("Tipo Operación", 80, 97);
        doc.text("Monto ($)", 160, 97);

        doc.setFont("helvetica", "normal");
        let yPosition = 106;

        $scope.cuenta.historial.forEach((mov) => {
            if (yPosition > 275) { doc.addPage(); yPosition = 20; }
            doc.text(mov.fecha, 18, yPosition);
            doc.text(mov.tipo, 80, yPosition);
            doc.text(`$${mov.monto.toFixed(2)}`, 160, yPosition);
            yPosition += 9;
        });

        doc.save(`Estado_Cuenta_PokemonBank.pdf`);
    };

}]);
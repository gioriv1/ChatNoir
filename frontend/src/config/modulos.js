import { LayoutDashboard, Package, ShoppingCart, Truck, Users, UserCircle } from 'lucide-react';

export const MODULOS = [
    {
        to: '/panel',
        label: 'Inicio',
        icon: LayoutDashboard,
        roles: ['ADMC', 'ADMS', 'EMPS'],
        descripcion: 'Resumen de tu sesión y accesos rápidos.',
        enMenuInicio: false
    },
    {
        to: '/productos',
        label: 'Productos',
        icon: Package,
        roles: ['ADMC', 'ADMS', 'EMPS'],
        descripcion: 'Consulta productos, su stock y el reporte de existencias.',
        descripcionAdmin: 'Registra, modifica y elimina productos. Consulta stock y existencias.'
    },
    {
        to: '/ventas',
        label: 'Ventas',
        icon: ShoppingCart,
        roles: ['ADMC', 'ADMS', 'EMPS'],
        descripcion: 'Registra nuevas ventas y consulta las ventas realizadas.',
        descripcionAdmin: 'Registra ventas, consúltalas y cancélalas si es necesario.'
    },
    {
        to: '/compras',
        label: 'Compras',
        icon: Truck,
        roles: ['ADMC', 'ADMS'],
        descripcion: 'Crea pedidos de compra, atiéndelos para aumentar el stock y consulta el reporte.'
    },
    {
        to: '/empleados',
        label: 'Empleados',
        icon: Users,
        roles: ['ADMC', 'ADMS'],
        descripcion: 'Da de alta empleados (se les crea su usuario), modifícalos o dalos de baja.'
    },
    {
        to: '/perfil',
        label: 'Mi perfil',
        icon: UserCircle,
        roles: ['ADMC', 'ADMS', 'EMPS'],
        descripcion: 'Consulta tus datos y cambia tu contraseña.'
    }
];

export const modulosPorRol = (rol) => MODULOS.filter(m => m.roles.includes(rol));

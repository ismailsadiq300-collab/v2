import type { Order } from '@/types/menu';

const localOrdersKey = 'alfanar-local-orders';

type StoredOrder = Omit<Order, 'timestamp'> & {
  timestamp: string;
};

const isOrderStatus = (status: unknown): status is Order['status'] =>
  status === 'new' || status === 'preparing' || status === 'ready' || status === 'served';

const readStoredOrders = (): StoredOrder[] => {
  if (typeof window === 'undefined') return [];

  try {
    const parsed = JSON.parse(window.localStorage.getItem(localOrdersKey) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredOrders = (orders: StoredOrder[]) => {
  window.localStorage.setItem(localOrdersKey, JSON.stringify(orders));
  window.dispatchEvent(new Event('local-orders-change'));
};

const toOrder = (order: StoredOrder): Order => ({
  ...order,
  status: isOrderStatus(order.status) ? order.status : 'new',
  timestamp: new Date(order.timestamp),
});

export const getLocalOrders = () =>
  readStoredOrders()
    .map(toOrder)
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

export const getLocalOrder = (orderId: string) =>
  getLocalOrders().find((order) => order.id === orderId) || null;

export const saveLocalOrder = (order: Omit<Order, 'id' | 'timestamp'> & { id?: string }) => {
  const nextOrder: StoredOrder = {
    ...order,
    id: order.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
  };

  writeStoredOrders([nextOrder, ...readStoredOrders()]);
  return toOrder(nextOrder);
};

export const updateLocalOrder = (
  orderId: string,
  update: Partial<Pick<Order, 'status' | 'notes'>>,
) => {
  let updatedOrder: Order | null = null;
  const nextOrders = readStoredOrders().map((order) => {
    if (order.id !== orderId) return order;

    const nextOrder: StoredOrder = {
      ...order,
      ...update,
      status: update.status && isOrderStatus(update.status) ? update.status : order.status,
    };
    updatedOrder = toOrder(nextOrder);
    return nextOrder;
  });

  writeStoredOrders(nextOrders);
  return updatedOrder;
};

export const isLocalOrderId = (orderId: string) => orderId.startsWith('local-');

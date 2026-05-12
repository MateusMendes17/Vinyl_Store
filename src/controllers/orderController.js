const db = require("../config/db");

const orderController = {
  // Listar todas as encomendas para o Staff
  getAllOrders: async (req, res) => {
    try {
      const [orders] = await db.query(`
                SELECT o.*, u.full_name as customer_name 
                FROM orders o 
                JOIN users u ON o.user_id = u.id 
                ORDER BY o.created_at DESC
            `);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  // Atualizar o estado (Accepted/Refused)
  updateStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body; // 'Completed' ou 'Refused'

      // 1. Verificar o estado atual antes de mudar (para evitar devolver stock duas vezes)
      const [currentOrder] = await db.query(
        "SELECT status FROM orders WHERE id = ?",
        [id],
      );
      if (currentOrder.length === 0)
        return res.status(404).json({ message: "Order not found" });

      const oldStatus = currentOrder[0].status;

      // 2. Se a encomenda passar para 'Refused' e não estava já recusada
      if (status === "Refused" && oldStatus !== "Refused") {
        // Ir buscar todos os itens desta encomenda
        const [items] = await db.query(
          "SELECT vinyl_id, quantity FROM order_items WHERE order_id = ?",
          [id],
        );

        // Devolver cada item ao stock
        for (let item of items) {
          await db.query(
            "UPDATE vinyls SET stock_quantity = stock_quantity + ? WHERE id = ?",
            [item.quantity, item.vinyl_id],
          );
        }
      }

      // 3. Atualizar o estado na tabela de encomendas
      await db.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);

      res.json({
        message: `Order marked as ${status} and stock updated if refused.`,
      });
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      res.status(500).json({ error: error.message });
    }
  },
};

module.exports = orderController;
